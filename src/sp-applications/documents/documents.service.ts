
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service.js";
import { DOCUMENT_CONFIG, DOCUMENT_TYPES, DocumentType, isDocumentType, getDocumentStatus } from "./document.constants.js";
import { fileTypeFromFile } from "file-type";
import fs from "node:fs/promises";
import path from "node:path";

@Injectable()
export class DocumentsService {
  private readonly isProduction: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.isProduction =
      this.configService.get<string>("NODE_ENV") === "production";
  }

  private getStoragePaths() {
    const storagePath =
      this.configService.getOrThrow<string>("storage_path");

    return {
      temp: path.resolve(storagePath, "sp-form", "temp"),
      documents: path.resolve(storagePath, "sp-form", "documents"),
    };
  }

  private async removeFile(filePath?: string) {
    if (!filePath) return;

    try {
      await fs.unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
    }
  }

  private async getApplication(applicationId: number, userId: number) {
    const application = await this.prisma.spForm.findFirst({
      where: {
        id: applicationId,
        createdByUserId: userId,
      },
      select: {
        id: true,
        applicationNumber: true,
        applicationStatus: true,
      },
    });

    if (!application) {
      throw new NotFoundException("Application not found");
    }

    if (application.applicationStatus !== "DRAFT") {
      throw new ForbiddenException(
        "Documents can only be uploaded for draft applications",
      );
    }

    return application;
  }

  private async verifyPan(
    filePath: string,
    fileName: string,
    documentType: DocumentType,
  ): Promise<string> {
    if (!this.isProduction) {
      // Same mock response structure as Nivaran.
      return documentType === "pan_card"
        ? "pan"
        : "pannnnnnnnn";
    }

    const apiUrl = this.configService.getOrThrow<string>("PAN_API_URL");
    const token = this.configService.getOrThrow<string>("PAN_API_TOKEN");

    const fileData = await fs.readFile(filePath);

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token,
      },
      body: JSON.stringify({
        app_no: "",
        app_type: "",
        filename: fileName,
        filedata: fileData.toString("base64"),
      }),
    });

    if (!response.ok) {
      throw new InternalServerErrorException("PAN verification service failed");
    }

    const result = await response.json();

    const classification =
      result?.result?.[0]?.classes?.[0];

    if (typeof classification !== "string") {
      throw new BadRequestException("PAN document verification failed");
    }

    return classification.toLowerCase();
  }

  private async verifyAadhaar(
    filePath: string,
    fileName: string,
  ): Promise<{
    status: string;
    maskedBuffer?: Buffer;
  }> {
    if (!this.isProduction) {
      // Same local mock status as Nivaran.
      return { status: "A" };
    }

    const apiUrl =
      this.configService.getOrThrow<string>("AADHAAR_MASK_API_URL");

    const token =
      this.configService.getOrThrow<string>("AADHAAR_MASK_API_TOKEN");

    const fileData = await fs.readFile(filePath);

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token,
      },
      body: JSON.stringify({
        app_no: "",
        app_type: "",
        security_key: "",
        filename: fileName,
        filedata: fileData.toString("base64"),
      }),
    });

    if (!response.ok) {
      throw new InternalServerErrorException(
        "Aadhaar verification service failed",
      );
    }

    const result = await response.json();

    const status = result?.status;

    if (!["P", "A", "S"].includes(status)) {
      throw new BadRequestException(
        "Aadhaar document validation failed",
      );
    }

    if (status === "P") {
      const base64String = result?.result
        ?.split(";base64,")
        .pop();

      if (!base64String) {
        throw new BadRequestException(
          "Unable to retrieve masked Aadhaar document",
        );
      }

      return {
        status,
        maskedBuffer: Buffer.from(base64String, "base64"),
      };
    }

    return { status };
  }

  private async getUploadStatus(applicationId: number) {
    const savedDocuments = await this.prisma.spFormDocument.findMany({
      where: { spFormId: applicationId },
      select: {
        id: true,
        documentType: true,
        mimeType: true,
        fileName: true,
        actualFileName: true,
        createdAt: true,
        updatedAt: true,
      },
    });

const uploadedTypes: DocumentType[] = savedDocuments
  .map((document: { documentType: string | null }) => document.documentType)
  .filter(
    (type: string | null): type is DocumentType =>
      type !== null && isDocumentType(type),
  );

    const status = getDocumentStatus(uploadedTypes);

    const documents = Object.fromEntries(
      DOCUMENT_TYPES.map((type) => {
        const saved = savedDocuments.find(
          (document) => document.documentType === type,
        );

        return [
          type,
          saved
            ? {
                uploaded: true,
                documentId: saved.id,
                mimeType: saved.mimeType,
                fileName: saved.fileName,
                actualFileName: saved.actualFileName,
                createdAt: saved.createdAt,
                updatedAt: saved.updatedAt,
              }
            : { uploaded: false },
        ];
      }),
    );

    return {
      ...status,
      documents,
    };
  }

  async uploadDocument(
    applicationId: number,
    userId: number,
    documentTypeValue: string,
    file: Express.Multer.File,
  ) {
    if (!file?.path) {
      throw new BadRequestException("Please select a document");
    }

    const temporaryFile = file.path;
    let finalFile: string | undefined;
    let backupFile: string | undefined;
    let newFileMoved = false;

    try {
      if (!isDocumentType(documentTypeValue)) {
        throw new BadRequestException("Invalid document type");
      }

      const documentType = documentTypeValue;
      const documentConfig = DOCUMENT_CONFIG[documentType];

      if (file.size > documentConfig.maxSize) {
        throw new BadRequestException(
          `${documentConfig.label} maximum size is ${
            documentConfig.maxSize / 1024
          } KB`,
        );
      }

      const application = await this.getApplication(
        applicationId,
        userId,
      );

      const extension = path.extname(file.originalname).toLowerCase();

      if (!documentConfig.extensions.includes(extension as never)) {
        throw new BadRequestException("Invalid document extension");
      }

      const detected = await fileTypeFromFile(temporaryFile);

      const allowedMimeTypes: readonly string[] =
  documentConfig.mimeTypes;

if (
  !detected ||
  !allowedMimeTypes.includes(detected.mime)
) {
  throw new BadRequestException(
    "Invalid document content or format",
  );
}

      const panClassification = await this.verifyPan(
        temporaryFile,
        file.originalname,
        documentType,
      );

      if (panClassification === "pan" && documentType !== "pan_card") {
        throw new BadRequestException(
          `PAN document cannot be uploaded as ${documentConfig.label}`,
        );
      }

      if (panClassification !== "pan" && documentType === "pan_card") {
        throw new BadRequestException(
          "Invalid PAN document. Please upload PAN only",
        );
      }

      let savedBuffer: Buffer | undefined;

      if (documentType === "address_proof") {
        const aadhaarResult = await this.verifyAadhaar(
          temporaryFile,
          file.originalname,
        );

        if (aadhaarResult.status === "P") {
          savedBuffer = aadhaarResult.maskedBuffer;
        }
      }

      const storage = this.getStoragePaths();

      const applicationDirectory = path.resolve(
        storage.documents,
        String(application.id),
      );

      await fs.mkdir(applicationDirectory, { recursive: true });

      const saveFileName =
        documentType === "candidate_photo"
          ? `P_${application.applicationNumber}${extension}`
          : documentType === "candidate_signature"
            ? `S_${application.applicationNumber}${extension}`
            : `${application.applicationNumber}_${documentType}${extension}`;

      finalFile = path.resolve(applicationDirectory, saveFileName);

      const existingDocument = await this.prisma.spFormDocument.findFirst({
        where: {
          spFormId: application.id,
          documentType,
        },
      });

      // Keep the previous file safe until the new document is ready.
      if (existingDocument?.fileName) {
        const oldPath = path.resolve(
          applicationDirectory,
          existingDocument.fileName,
        );

        try {
          await fs.access(oldPath);
          backupFile = `${oldPath}.backup-${Date.now()}`;
          await fs.rename(oldPath, backupFile);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
            throw error;
          }
        }
      }

      if (savedBuffer) {
        await fs.writeFile(finalFile, savedBuffer);
      } else {
        await fs.rename(temporaryFile, finalFile);
      }

      newFileMoved = true;

      const now = new Date();

      try {
        if (existingDocument) {
          await this.prisma.spFormDocument.update({
            where: { id: existingDocument.id },
            data: {
              mimeType: detected.mime,
              fileName: saveFileName,
              actualFileName: file.originalname,
              updatedAt: now,
            },
          });
        } else {
          await this.prisma.spFormDocument.create({
            data: {
              spFormId: application.id,
              documentType,
              mimeType: detected.mime,
              fileName: saveFileName,
              actualFileName: file.originalname,
              createdAt: now,
              updatedAt: now,
            },
          });
        }
      } catch (error) {
        await this.removeFile(finalFile);
        newFileMoved = false;

        if (backupFile) {
          await fs.rename(backupFile, finalFile);
          backupFile = undefined;
        }

        throw error;
      }

      if (backupFile) {
        await this.removeFile(backupFile);
        backupFile = undefined;
      }

      const status = await this.getUploadStatus(application.id);

      return {
        message: "Document uploaded successfully",
        data: {
          applicationId: application.id,
          ...status,
        },
      };
    } catch (error) {
      if (!newFileMoved && backupFile) {
        try {
          await fs.rename(backupFile, finalFile!);
        } catch {
          // Preserve the original error; investigate backup if restoration fails.
        }
      }

      throw error;
    } finally {
      await this.removeFile(temporaryFile);
    }
  }

  async getDocuments(applicationId: number, userId: number) {
    await this.getApplication(applicationId, userId);

    const status = await this.getUploadStatus(applicationId);

    return {
      message: "Document status retrieved successfully",
      data: {
        applicationId,
        ...status,
      },
    };
  }
}

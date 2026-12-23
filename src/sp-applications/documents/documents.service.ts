import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from "@nestjs/common";
import { ZipArchive } from "archiver";
import puppeteer from "puppeteer";
import type { Browser } from "puppeteer";
import { PDFDocument } from "pdf-lib";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service.js";
import { DOCUMENT_CONFIG, DOCUMENT_TYPES, DocumentType, isDocumentType, getDocumentStatus } from "./document.constants.js";
import { fileTypeFromFile } from "file-type";
import fs from "node:fs/promises";
import path from "node:path";
import { SpForm } from "../../generated/prisma/client.js";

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

    if (!["DRAFT", "DISCREPANCY"].includes(application.applicationStatus)) {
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
        // createdAt: true,
        // updatedAt: true,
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
              // createdAt: saved.createdAt,
              // updatedAt: saved.updatedAt,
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
    userId: number | null,
    documentTypeValue: string,
    file: Express.Multer.File,
    prevalidatedApplication?: SpForm,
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
          `${documentConfig.label} maximum size is ${documentConfig.maxSize / 1024
          } KB`,
        );
      }

      const application = prevalidatedApplication
        ? prevalidatedApplication
        : await this.getApplication(applicationId, userId!);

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

  async getDocumentsForSso(applicationId: number) {
    const application = await this.prisma.spForm.findUnique({
      where: { id: applicationId },
      select: {
        id: true,
        applicationNumber: true,
        applicationStatus: true,
        trainingComplete: true,
        trainingHrsCompleted: true,
        trainingHrsSelected: true,
        trainingPayment: true,
        trainingStatus: true,
        urn: true
      },
    });

    if (!application) {
      throw new NotFoundException("Application not found");
    }

    const status = await this.getUploadStatus(applicationId);

    return {
      applicationId,
      applicationNumber: application.applicationNumber,
      applicationStatus: application.applicationStatus,
      training: {
        trainingHrsSelected: application.trainingHrsSelected,
        trainingHrsCompleted: application.trainingHrsCompleted,
        trainingComplete: application.trainingComplete,
        trainingPayment: application.trainingPayment,
        trainingStatus: application.trainingStatus
      },
      urn: application.urn,
      ...status,
    };
  }

  async getDocumentsForRrb(applicationId: number, userId: number) {
    const application = await this.prisma.spForm.findFirst({
      where: {
        id: applicationId,
        createdByUserId: userId,
      },
      select: {
        id: true,
      },
    });

    if (!application) {
      throw new NotFoundException("Application not found");
    }

    const status = await this.getUploadStatus(applicationId);

    return {
      applicationId,
      ...status,
    };
  }

  async getDocumentFileForSso(
    applicationId: number,
    documentId: number,
  ) {
    const document = await this.prisma.spFormDocument.findFirst({
      where: {
        id: documentId,
        spFormId: applicationId,
      },
      select: {
        id: true,
        fileName: true,
        actualFileName: true,
        mimeType: true,
      },
    });

    if (!document?.fileName) {
      throw new NotFoundException("Document not found");
    }

    // Only allow the stored filename, never a supplied filesystem path.
    if (path.basename(document.fileName) !== document.fileName) {
      throw new BadRequestException("Invalid document filename");
    }

    const storage = this.getStoragePaths();

    const applicationDirectory = path.resolve(
      storage.documents,
      String(applicationId),
    );

    const filePath = path.resolve(
      applicationDirectory,
      document.fileName,
    );

    if (path.dirname(filePath) !== applicationDirectory) {
      throw new BadRequestException("Invalid document path");
    }

    let buffer: Buffer;

    try {
      buffer = await fs.readFile(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        throw new NotFoundException("Document file not found in storage");
      }

      throw error;
    }

    return {
      buffer,
      mimeType: document.mimeType || "application/octet-stream",
      fileName: document.actualFileName || document.fileName,
    };
  }

  async generateDocumentsZip(
    applicationId: number,
  ): Promise<{ archive: ZipArchive; fileName: string }> {
    const application = await this.prisma.spForm.findUnique({
      where: { id: applicationId },
      select: {
        id: true,
        applicationNumber: true,
      },
    });

    if (!application) {
      throw new NotFoundException("SP Application not found.");
    }

    const documents = await this.prisma.spFormDocument.findMany({
      where: { spFormId: applicationId },
      select: {
        fileName: true,
        actualFileName: true,
      },
    });

    if (!documents.length) {
      throw new NotFoundException(
        "No documents found for this SP application.",
      );
    }

    const storagePath = this.configService.getOrThrow<string>("storage_path");
    const documentsDirectory = path.resolve(
      storagePath,
      "sp-form",
      "documents",
      String(applicationId),
    );

    // Validate all files before starting the ZIP stream.
    const files: { filePath: string; entryName: string }[] = [];

    for (const document of documents) {
      if (!document.fileName) {
        continue;
      }

      // Prevent path traversal from stored filenames.
      const storedFileName = path.basename(document.fileName);

      if (storedFileName !== document.fileName) {
        throw new InternalServerErrorException(
          "Invalid document filename in database.",
        );
      }

      const filePath = path.resolve(documentsDirectory, storedFileName);

      try {
        await fs.access(filePath);
      } catch {
        throw new NotFoundException(
          `Uploaded document not found: ${storedFileName}`,
        );
      }

      files.push({
        filePath,
        entryName: storedFileName,
      });
    }

    if (!files.length) {
      throw new NotFoundException(
        "No valid uploaded documents found for this application.",
      );
    }
    // console.log("Archiver type:", typeof archiver);
    // console.log("Archiver keys:", Object.keys(archiver as object));
    // console.dir(archiver, { depth: 2 });
    const archive = new ZipArchive({
      zlib: { level: 9 },
    });

    for (const file of files) {
      archive.file(file.filePath, { name: file.entryName });
    }

    const fileName = `${application.applicationNumber || application.id}_documents.zip`;

    // Start ZIP generation.
    void archive.finalize();

    return { archive, fileName };
  }


  private getDocumentLabel(documentType: string | null): string {
    const labels: Record<string, string> = {
      candidate_photo: "Candidate Photograph",
      candidate_signature: "Candidate Signature",
      pan_card: "PAN Card",
      address_proof: "Address Proof",
      education_proof: "Education Qualification Proof",
      emp_id_card: "Employee Identity Card",
      other_doc: "Other Supporting Document",
    };

    return documentType
      ? labels[documentType] || documentType.replace(/_/g, " ")
      : "Supporting Document";
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (char) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };

      return entities[char];
    });
  }

private async renderDocumentHtml(html: string): Promise<Buffer> {
  console.log("[KYC-PDF] Launching Puppeteer for document");

  const browser = await puppeteer.launch({
    ...(process.env.PUPPETEER_EXECUTABLE_PATH && {
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
    }),
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
    ],
  });

  try {
    const page = await browser.newPage();

    try {
      await page.setContent(html, {
        waitUntil: "load",
        timeout: 60000,
      });

      await page.evaluate(async () => {
        await document.fonts.ready;
      });

      const client = await page.createCDPSession();

      try {
        const result = await client.send("Page.printToPDF", {
          printBackground: true,
          preferCSSPageSize: true,
          scale: 1,
          paperWidth: 8.5,
          paperHeight: 11,
          marginTop: 0,
          marginRight: 0,
          marginBottom: 0,
          marginLeft: 0,
          transferMode: "ReturnAsBase64",
        });

        const pdfBuffer = Buffer.from(result.data, "base64");

        console.log("[KYC-PDF] PDF generated:", pdfBuffer.length);

        return pdfBuffer;
      } finally {
        await client.detach().catch(() => {});
      }
    } finally {
      await page.close().catch(() => {});
    }
  } catch (error) {
    console.error("[KYC-PDF] HTML rendering failed:", error);
    throw error;
  } finally {
    if (browser.connected) {
      await browser.close().catch(() => {});
    }
  }
}

  async generateDocumentsPdf(applicationId: number): Promise<Buffer> {
  console.log("[KYC-PDF] Starting document generation:", applicationId);

  const application = await this.prisma.spForm.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      applicationNumber: true,
    },
  });

  if (!application) {
    throw new NotFoundException("SP Application not found.");
  }

  const documents = await this.prisma.spFormDocument.findMany({
    where: { spFormId: applicationId },
    select: {
      documentType: true,
      mimeType: true,
      fileName: true,
      actualFileName: true,
    },
  });

  if (!documents.length) {
    throw new NotFoundException("No documents found for this SP application.");
  }

  const storagePath = this.configService.getOrThrow<string>("storage_path");

  const documentsDirectory = path.resolve(
    storagePath,
    "sp-form",
    "documents",
    String(applicationId),
  );

  console.log("[KYC-PDF] Application:", application.applicationNumber);
  console.log("[KYC-PDF] Documents found:", documents.length);
  console.log("[KYC-PDF] Storage directory:", documentsDirectory);

  const mergedPdf = await PDFDocument.create();

  // const browser = await puppeteer.launch({
  //   ...(process.env.PUPPETEER_EXECUTABLE_PATH && {
  //     executablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
  //   }),
  //   headless: true,
  //   args: [
  //     "--no-sandbox",
  //     "--disable-setuid-sandbox",
  //     "--disable-dev-shm-usage",
  //   ],
  // });

  try {
    for (const [index, document] of documents.entries()) {
      console.log("[KYC-PDF] Processing document:", index + 1, {
        documentType: document.documentType,
        fileName: document.fileName,
        mimeType: document.mimeType,
      });

      if (!document.fileName || !document.mimeType) {
        console.warn("[KYC-PDF] Skipping document: filename or MIME type missing");
        continue;
      }

      const storedFileName = path.basename(document.fileName);

      if (storedFileName !== document.fileName) {
        throw new BadRequestException("Invalid document filename.");
      }

      const filePath = path.resolve(documentsDirectory, storedFileName);

      console.log("[KYC-PDF] Reading file:", filePath);

      const fileBuffer = await fs.readFile(filePath);

      console.log("[KYC-PDF] File read successfully:", {
        fileName: storedFileName,
        size: fileBuffer.length,
      });

      const label = this.escapeHtml(
        this.getDocumentLabel(document.documentType),
      );

      const mimeType = document.mimeType.toLowerCase();

      if (mimeType.startsWith("image/")) {
        console.log("[KYC-PDF] Processing image:", storedFileName);

        const imageData = fileBuffer.toString("base64");

        const html = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="UTF-8">
              <style>
                body {
                  font-family: Arial, sans-serif;
                  margin: 0;
                  padding: 10px;
                  color: #222;
                }
                .document-title {
                  font-size: 18px;
                  font-weight: bold;
                  border-bottom: 2px solid #333;
                  padding-bottom: 10px;
                  margin-bottom: 20px;
                }
                .document-image {
                  display: block;
                  max-width: 100%;
                  max-height: 245mm;
                  object-fit: contain;
                  margin: 0 auto;
                }
              </style>
            </head>
            <body>
              <div class="document-title">${label}</div>
              <img
                class="document-image"
                src="data:${mimeType};base64,${imageData}"
              >
            </body>
          </html>
        `;

        console.log("[KYC-PDF] Rendering image to PDF:", storedFileName);

        const imagePdfBuffer = await this.renderDocumentHtml(html);

        console.log("[KYC-PDF] Image PDF generated:", imagePdfBuffer.length);

        const imagePdf = await PDFDocument.load(imagePdfBuffer);

        const pages = await mergedPdf.copyPages(
          imagePdf,
          imagePdf.getPageIndices(),
        );

        pages.forEach((page) => mergedPdf.addPage(page));

        console.log("[KYC-PDF] Image pages appended:", pages.length);

      } else if (mimeType === "application/pdf") {
        console.log("[KYC-PDF] Processing uploaded PDF:", storedFileName);

        const headingHtml = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="UTF-8">
              <style>
                body {
                  font-family: Arial, sans-serif;
                  color: #222;
                }
                h2 {
                  font-size: 20px;
                  border-bottom: 2px solid #333;
                  padding-bottom: 12px;
                }
              </style>
            </head>
            <body>
              <h2>${label}</h2>
            </body>
          </html>
        `;

        console.log("[KYC-PDF] Generating PDF heading:", storedFileName);

        const headingBuffer = await this.renderDocumentHtml(headingHtml);

        const headingPdf = await PDFDocument.load(headingBuffer);

        const headingPages = await mergedPdf.copyPages(
          headingPdf,
          headingPdf.getPageIndices(),
        );

        headingPages.forEach((page) => mergedPdf.addPage(page));

        console.log("[KYC-PDF] Heading pages appended:", headingPages.length);

        console.log("[KYC-PDF] Loading uploaded PDF:", storedFileName);

        const sourcePdf = await PDFDocument.load(fileBuffer, {
          ignoreEncryption: true,
        });

        console.log(
          "[KYC-PDF] Uploaded PDF loaded. Pages:",
          sourcePdf.getPageCount(),
        );

        const sourcePages = await mergedPdf.copyPages(
          sourcePdf,
          sourcePdf.getPageIndices(),
        );

        sourcePages.forEach((page) => mergedPdf.addPage(page));

        console.log("[KYC-PDF] Uploaded PDF pages appended:", sourcePages.length);

      } else {
        throw new BadRequestException(
          `Unsupported document format for ${storedFileName}: ${mimeType}`,
        );
      }

      console.log(
        "[KYC-PDF] Current merged page count:",
        mergedPdf.getPageCount(),
      );
    }

    if (mergedPdf.getPageCount() === 0) {
      throw new NotFoundException("No supported documents found.");
    }

    console.log("[KYC-PDF] Saving merged PDF...");
    console.log("[KYC-PDF] Total pages:", mergedPdf.getPageCount());

    const finalBuffer = Buffer.from(await mergedPdf.save());

    console.log("[KYC-PDF] Final PDF generated:", finalBuffer.length);

    return finalBuffer;

  } catch (error) {
    console.error("[KYC-PDF] Document generation failed:", error);
    throw error;
  } finally {
  }
}

  private async getApplicationForSsoUpload(applicationId: number) {
    const application = await this.prisma.spForm.findUnique({
      where: {
        id: applicationId,
      },
    });

    if (!application) {
      throw new NotFoundException('Application not found.');
    }

    if (application.applicationStatus !== 'DISCREPANCY') {
      throw new ForbiddenException(
        'Documents can only be uploaded for applications in discrepancy status.',
      );
    }

    return application;
  }

  private async processDocumentUpload(
    application: SpForm,
    documentTypeValue: string,
    file: Express.Multer.File,
  ) {
    return this.uploadDocument(
      application.id,
      null,
      documentTypeValue,
      file,
      application,
    );
  }

  async uploadDocumentForSso(
    applicationId: number,
    documentTypeValue: string,
    file: Express.Multer.File,
  ) {
    const application = await this.getApplicationForSsoUpload(applicationId);

    return this.processDocumentUpload(
      application,
      documentTypeValue,
      file,
    );
  }

}

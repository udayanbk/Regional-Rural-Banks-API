import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";

import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../prisma/prisma.service.js";

import * as fs from "node:fs/promises";
import * as path from "node:path";

import Handlebars from "handlebars";
import puppeteer from "puppeteer";
import type { Browser } from "puppeteer";

import { PDFDocument } from "pdf-lib";
import { DocumentsService } from "./documents/documents.service.js";

type DocumentRecord = {
  documentType: string | null;
  mimeType: string | null;
  fileName: string | null;
  actualFileName: string | null;
};

type PdfResult = {
  buffer: Buffer;
  fileName: string;
};

@Injectable()
export class SpApplicationPdfService {
  private readonly templateDirectory = path.resolve(
    process.cwd(),
    "src",
    "templates",
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly documentsService: DocumentsService,
  ) {
    Handlebars.registerHelper(
      "ifEquals",
      function (
        //   this: Handlebars.HelperDelegate,
        this: any,
        actual: unknown,
        expected: unknown,
        options: Handlebars.HelperOptions,
      ) {
        return actual === expected
          ? options.fn(this)
          : options.inverse(this);
      },
    );
  }

  /**
   * Generates the complete SP Application Form + Annexure PDF.
   */
  async generate(applicationId: number): Promise<PdfResult> {
    console.log("[SP-PDF] generate() started", applicationId);
    const application = await this.prisma.spForm.findUnique({
      where: { id: applicationId },
      include: {
        branch: {
          select: {
            branchCode: true,
            branchName: true,
          },
        },
      },
    });

    if (!application) {
      throw new NotFoundException("SP application not found.");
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

    const documentMap = new Map<string, DocumentRecord>(
      documents
        .filter(
          (document): document is typeof document & {
            documentType: string;
          } => Boolean(document.documentType),
        )
        .map((document) => [
          document.documentType,
          document,
        ]),
    );

    const storagePath =
      this.configService.getOrThrow<string>("storage_path");

    const applicationDocumentPath = path.resolve(
      storagePath,
      "sp-form",
      "documents",
      String(applicationId),
    );

    const candidateSignature = await this.getDocumentDataUri(
      documentMap.get("candidate_signature"),
      applicationDocumentPath,
    );

    const candidatePhoto = await this.getDocumentDataUri(
      documentMap.get("candidate_photo"),
      applicationDocumentPath,
    );

    const spForm = this.mapApplicationToTemplate(
      application,
      documentMap,
    );

    const templateData = {
      spForm,
      candidate_signature: {
        data_uri: candidateSignature,
        file_name: "",
      },
      candidate_photo: {
        data_uri: candidatePhoto,
        file_name: "",
      },
      asset_base_url: "",
    };

    console.log("[SP-PDF] Launching Puppeteer");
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
console.log("[SP-PDF] Browser launched");
    try {
      const formHtml = await this.renderTemplate(
        "SP_Form.hbs",
        templateData,
      );

      const annexureHtml = await this.renderTemplate(
        "SP_Annexure.hbs",
        templateData,
      );
console.log("Generating SP form PDF...");
      const formPdf = await this.htmlToPdf(browser, formHtml);
      console.log("SP form PDF generated:", formPdf.length);
console.log("Generating SP annexure PDF...");
      const annexurePdf = await this.htmlToPdf(browser, annexureHtml);
console.log("SP annexure PDF generated:", annexurePdf.length);
      const mergedPdf = await PDFDocument.create();
console.log("Merging PDFs...");
      await this.appendPdf(mergedPdf, formPdf);
      await this.appendPdf(mergedPdf, annexurePdf);

      const mergedBytes = await mergedPdf.save();

      const applicationNumber =
        application.applicationNumber || String(application.id);

      return {
        buffer: Buffer.from(mergedBytes),
        fileName: `SP_Application_${this.sanitizeFileName(applicationNumber)}.pdf`,
      };
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to generate SP application PDF: ${error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    } finally {
  if (browser.connected) {
    await browser.close().catch((closeError) => {
      console.error("Puppeteer browser close error:", closeError);
    });
  }
}
  }

  /**
   * Converts the RRB database structure into the property names
   * expected by the original Nivaran Handlebars templates.
   */
  private mapApplicationToTemplate(
    application: any,
    documentMap: Map<string, DocumentRecord>,
  ) {
    const fullName = [
      application.firstName,
      application.middleName,
      application.lastName,
    ]
      .filter(Boolean)
      .join(" ");

    const candidateName =
      application.candidateName || fullName || "";

    const communicationAddress = [
      application.commHouseNo,
      application.commStreet,
      application.commCity,
      application.commDistrict,
      application.commState,
      application.commPincode,
    ]
      .filter(Boolean)
      .join(", ");

    const permanentAddress = application.sameAsCommunication
      ? communicationAddress
      : [
        application.permHouseNo,
        application.permStreet,
        application.permCity,
        application.permDistrict,
        application.permState,
        application.permPincode,
      ]
        .filter(Boolean)
        .join(", ");

    const documentExists = (type: string) =>
      documentMap.has(type);

    const fitProperCriteria = {
      register_license: false,
      business_under_othername: false,
      refused_by_authority: false,
      refused_for_business: false,
      investigation_by_authority: false,
      convicted_by_law: false,
      banned_time: false,
      detail_prosecution: false,
      detail_prosecution_applicant: false,
      disqualification_164_2013: false,
      investigation_govt: false,
      guilty_by_authorities: false,
      adverse_notice: false,
      license_by_IRDA: false,
      explanation: false,
    };

    return {
      // Candidate / application details
      candidate_name: candidateName,
      reference_id: application.applicationNumber || "",
      pf_no: "",

      // Branch / bank details
      branch_code: application.branch?.branchCode || "",
      branch_addr: "",
      branch_name: application.branch?.branchName || "",

      // Step 1 details
      cif: application.cifNo || "",
      corp_agent_name: application.corpAgentName || "",
      reg_email: application.custEmail || "",
      reg_alt_email: application.secondEmail || "",
      contact_person_email: application.contactPersonEmail || "",
      form_1_place: application.place || "",
      form_1_date: this.formatDate(application.step1Date),

      // Personal details
      title: application.title || "",
      first_name: application.firstName || "",
      middle_name: application.middleName || "",
      last_name: application.lastName || "",
      dob: this.formatDate(application.dob),
      date_of_birth: this.formatDate(application.dob),
      place_of_birth: application.birthPlace || "",
      pan: application.pan || "",
      pan_no: application.pan || "",
      gender: application.gender || "",
      caste_category: application.casteCategory || "",
      nationality: application.nationality || "",

      // Address details
      comm_address: communicationAddress,
      permanent_address: permanentAddress,
      comm_house_no: application.commHouseNo || "",
      comm_street: application.commStreet || "",
      comm_city: application.commCity || "",
      comm_state: application.commState || "",
      comm_district: application.commDistrict || "",
      comm_pincode: application.commPincode || "",
      comm_contact_no: application.commContactNo || "",
      comm_mobile: application.commMobile || application.mobileNo || "",
      comm_email: application.commEmail || application.custEmail || "",

      perm_house_no: application.permHouseNo || "",
      perm_street: application.permStreet || "",
      perm_city: application.permCity || "",
      perm_state: application.permState || "",
      perm_district: application.permDistrict || "",
      perm_pincode: application.permPincode || "",
      perm_contact_no: application.permContactNo || "",
      perm_mobile: application.permMobile || "",
      perm_email: application.permEmail || "",

      // Education details
      education: application.education || "",
      roll_no: application.rollNo || "",
      board_university: application.board || "",
      month_of_passing: application.monthOfPassing || "",
      year_of_passing: application.yearOfPassing || "",
      professional: application.profession || "",
      other_qualification: application.otherQualification || "",

      // Examination details
      comp_or_gen: application.compositeOrGeneral || "",
      area_of_operations: application.areaOfOperations || "",
      preferred_exam_loc: application.examCenterLocation || "",
      exam_language: application.examLanguage || "",

      // Other Nivaran-only fields
      sp_cert_flag: "",
      sp_cert_flag_data: {},
      surreder_cert: "",

      // Document checklist
      docs_checklist: {
        sp_app_form: true,
        annex_1: true,

        // PAN card is used as DOB / age proof in RRB.
        dob_proof: documentExists("pan_card"),
        pan_card_copy: documentExists("pan_card"),

        curr_addr_proof: documentExists("address_proof"),
        edu_qualification: documentExists("education_proof"),
        bank_emp_id_card: documentExists("emp_id_card"),

        // These documents are not currently collected in RRB.
        tcc: false,
        score_card: false,
        adhaar_card: false,
      },

      // Annexure defaults retained from the original Nivaran template.
      fit_proper_criteria: fitProperCriteria,
    };
  }

  /**
   * Reads an uploaded document and returns a Base64 data URI.
   * The basename and resolved path checks prevent path traversal.
   */
  private async getDocumentDataUri(
    document: DocumentRecord | undefined,
    applicationDocumentPath: string,
  ): Promise<string> {
    if (!document?.fileName) {
      return "";
    }

    const safeFileName = path.basename(document.fileName);

    if (safeFileName !== document.fileName) {
      throw new InternalServerErrorException(
        "Invalid document file path.",
      );
    }

    const filePath = path.resolve(
      applicationDocumentPath,
      safeFileName,
    );

    if (!filePath.startsWith(applicationDocumentPath + path.sep)) {
      throw new InternalServerErrorException(
        "Invalid document storage path.",
      );
    }

    try {
      const fileBuffer = await fs.readFile(filePath);

      const mimeType =
        document.mimeType || "application/octet-stream";

      return `data:${mimeType};base64,${fileBuffer.toString("base64")}`;
    } catch {
      throw new NotFoundException(
        `Uploaded document not found: ${safeFileName}`,
      );
    }
  }

  /**
   * Compiles and renders an HBS template.
   */
  private async renderTemplate(
    templateName: string,
    data: Record<string, any>,
  ): Promise<string> {
    const templatePath = path.resolve(
      this.templateDirectory,
      templateName,
    );

    try {
      const templateContent = await fs.readFile(
        templatePath,
        "utf8",
      );

      const template = Handlebars.compile(templateContent, {
        strict: false,
      });

      return template(data);
    } catch (error) {
      throw new InternalServerErrorException(
        `Unable to render template ${templateName}: ${error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  }

  /**
   * Converts rendered HTML into a PDF buffer.
   */
private async htmlToPdf(
  browser: Browser,
  html: string,
): Promise<Buffer> {
  console.log("[SP-PDF] htmlToPdf started");

  const page = await browser.newPage();

  try {
    await page.setContent(html, {
      waitUntil: "load",
      timeout: 60000,
    });

    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    console.log("[SP-PDF] HTML and fonts loaded");

    const client = await page.createCDPSession();

    try {
      console.log("[SP-PDF] Generating PDF using CDP base64");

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

      console.log("[SP-PDF] PDF generated:", pdfBuffer.length);

      return pdfBuffer;
    } finally {
      await client.detach().catch(() => {});
    }
  } catch (error) {
    console.error("[SP-PDF] htmlToPdf failed:", error);
    throw error;
  } finally {
    await page.close().catch(() => {});
  }
}

  /**
   * Copies all pages from a source PDF into the merged PDF.
   */
  private async appendPdf(
    destination: PDFDocument,
    sourceBuffer: Buffer,
  ): Promise<void> {
    const source = await PDFDocument.load(sourceBuffer);

    const pages = await destination.copyPages(
      source,
      source.getPageIndices(),
    );

    for (const page of pages) {
      destination.addPage(page);
    }
  }

  private formatDate(value: Date | string | null): string {
    if (!value) {
      return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
  }

  private sanitizeFileName(value: string): string {
    return value.replace(/[^a-zA-Z0-9_-]/g, "_");
  }


  async generateWithKyc(applicationId: number): Promise<PdfResult> {
  console.log("[SP-KYC-PDF] Starting generation:", applicationId);

  console.log("[SP-KYC-PDF] Generating SP Form...");
  const spFormResult = await this.generate(applicationId);
  console.log(
    "[SP-KYC-PDF] SP Form generated:",
    spFormResult.buffer.length,
  );

  console.log("[SP-KYC-PDF] Generating KYC documents...");
  const kycBuffer =
    await this.documentsService.generateDocumentsPdf(applicationId);
  console.log("[SP-KYC-PDF] KYC PDF generated:", kycBuffer.length);

  console.log("[SP-KYC-PDF] Merging PDFs...");

  const mergedPdf = await PDFDocument.create();

  for (const pdfBuffer of [spFormResult.buffer, kycBuffer]) {
    const sourcePdf = await PDFDocument.load(pdfBuffer, {
      ignoreEncryption: true,
    });

    const copiedPages = await mergedPdf.copyPages(
      sourcePdf,
      sourcePdf.getPageIndices(),
    );

    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }

  const buffer = Buffer.from(await mergedPdf.save());

  console.log("[SP-KYC-PDF] Final PDF generated:", buffer.length);

  return {
    buffer,
    fileName: `application_${applicationId}_with_kyc.pdf`,
  };
}

}
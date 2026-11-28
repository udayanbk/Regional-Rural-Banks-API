
import {
  BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

const MAX_UPLOAD_SIZE = 500 * 1024;

export const DocumentUploadInterceptor = FileInterceptor("file", {
  storage: diskStorage({
    destination: (req, file, callback) => {
  const storagePath =
    process.env.storage_path || process.env.STORAGE_PATH;

  if (!storagePath) {
    return callback(
      new Error("storage_path is not configured. Check backend .env.local"),
      "",
    );
  }

  const tempPath = path.resolve(storagePath, "sp-form", "temp");

  fs.mkdir(tempPath, { recursive: true }, (error) => {
    if (error) {
      return callback(error, "");
    }

    callback(null, tempPath);
  });
},

    filename: (_req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();

      callback(null, `${randomUUID()}${extension}`);
    },
  }),

  limits: {
    fileSize: MAX_UPLOAD_SIZE,
    files: 1,
  },

  fileFilter: (_req, file, callback) => {
    const originalName = file.originalname;
    const extension = path.extname(originalName).toLowerCase();

    const allowedExtensions = [
      ".jpg",
      ".jpeg",
      ".png",
      ".pdf",
    ];

    const doubleExtensionPattern =
      /\.(\w{1,5})\.(php|exe|js|sh|bat|cmd|scr|vbs)$/i;

    const invalidFilenamePattern =
      /[!$%^&#*+|~=`{}\[\]";'<>?]/;

    if (doubleExtensionPattern.test(originalName)) {
      return callback(
        new BadRequestException("Double extension file not allowed"),
        false,
      );
    }

    if (invalidFilenamePattern.test(originalName)) {
      return callback(
        new BadRequestException("Invalid characters in filename"),
        false,
      );
    }

    if (!allowedExtensions.includes(extension)) {
      return callback(
        new BadRequestException("Only JPG, JPEG, PNG and PDF files are allowed"),
        false,
      );
    }

    callback(null, true);
  },
});

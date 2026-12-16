
import path from "node:path";

const storagePath = process.env.storage_path;

if (!storagePath) {
  throw new Error("storage_path environment variable is not configured");
}

export const config = {
  storage: {
    sp_form: {
      documents: path.resolve(storagePath, "sp-form", "documents"),
      temp: path.resolve(storagePath, "sp-form", "temp"),
      downloads: path.resolve(storagePath, "sp-form", "downloads"),
      "sp-form-downloads": path.resolve(storagePath, "sp-form", "sp-form-downloads"),
    },
    sp_exam: path.resolve(storagePath, "sp_exam"),
  },
};

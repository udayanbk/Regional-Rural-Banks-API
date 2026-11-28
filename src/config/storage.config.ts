
import path from "node:path";
import { ConfigService } from "@nestjs/config";

export const getStorageConfig = (configService: ConfigService) => {
  const storagePath = configService.getOrThrow<string>("storage_path");

  return {
    documents: path.resolve(storagePath, "sp-form", "documents"),
    temp: path.resolve(storagePath, "sp-form", "temp"),
    downloads: path.resolve(storagePath, "sp-form", "downloads"),
    spFormDownloads: path.resolve(storagePath, "sp-form", "sp-form-downloads"),
  };
};

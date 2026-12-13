import { Injectable } from '@nestjs/common';

@Injectable()
export class SsoDataUploadsService {
  async bulkUrn(file?: Express.Multer.File) {
    console.log('hi - Bulk Update URN', file?.originalname);
    return { success: true, message: 'hi - Bulk Update URN' };
  }

  async iiiStatus(file?: Express.Multer.File) {
    console.log('hi - SP III Status Dump', file?.originalname);
    return { success: true, message: 'hi - SP III Status Dump' };
  }

  async cor(file?: Express.Multer.File) {
    console.log('hi - COR Dump', file?.originalname);
    return { success: true, message: 'hi - COR Dump' };
  }

  async freshTraining(file?: Express.Multer.File) {
    console.log('hi - Fresh Training Report', file?.originalname);
    return { success: true, message: 'hi - Fresh Training Report' };
  }

  async renewalTraining(file?: Express.Multer.File) {
    console.log('hi - Renewal Training Report', file?.originalname);
    return { success: true, message: 'hi - Renewal Training Report' };
  }

  async examCenters(file?: Express.Multer.File) {
    console.log('hi - SP Exam Centers Update', file?.originalname);
    return { success: true, message: 'hi - SP Exam Centers Update' };
  }
}

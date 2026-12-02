import { Module } from "@nestjs/common";
import { CommonModule } from "../common/common.module.js";
import { RegistrationsController } from "./registrations.controller.js";
import { RegistrationsService } from "./registrations.service.js";

@Module({
  imports: [CommonModule],
  controllers: [RegistrationsController],
  providers: [RegistrationsService],
})
export class RegistrationsModule {}
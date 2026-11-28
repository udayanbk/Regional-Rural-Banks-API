import { Module } from "@nestjs/common";
import { BanksController } from "./banks.controller.js";
import { BanksService } from "./banks.service.js";
import { AuthModule } from "../auth/auth.module.js";

@Module({
  imports: [AuthModule],
  controllers: [BanksController],
  providers: [BanksService],
})
export class BanksModule {}
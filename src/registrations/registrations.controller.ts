import {
  Body,
  Controller,
  Get,
  Patch,
  Param,
  ParseIntPipe,
  Query,
  Req,
  Post,
} from "@nestjs/common";
import type { Request } from "express";

import { RegistrationsService } from "./registrations.service.js";
import { SessionAuthService } from "../common/services/session-auth.service.js";
import { CreateRegistrationDto } from "./dto/create-registration.dto.js";
import { SSO_ROLES } from "../common/constants/roles.constant.js";

@Controller("registrations")
export class RegistrationsController {
  constructor(
    private readonly registrationsService: RegistrationsService,
    private readonly sessionAuthService: SessionAuthService,
  ) {}

  @Post()
  create(@Body() body: CreateRegistrationDto) {
    return this.registrationsService.create(body);
  }

  @Get("rrb")
  async getRrbRegistrations(
    @Req() request: Request,
    @Query("page") page = "1",
    @Query("search") search = "",
    @Query("status") status?: string,
  ) {
    const user =
      // await this.sessionAuthService.validateSSOSalesSupportOfficer(request);
      await this.sessionAuthService.validateSSO(request, SSO_ROLES.SOE);

    return this.registrationsService.getRrbRegistrations(
      user.bankId,
      Number(page),
      search,
      status,
    );
  }

  @Get("rrb/:id")
  async getRrbRegistration(
    @Req() request: Request,
    @Param("id", ParseIntPipe) id: number,
  ) {
    const user =
      // await this.sessionAuthService.validateSSOSalesSupportOfficer(request);
      await this.sessionAuthService.validateSSO(request, SSO_ROLES.SOE);

    return this.registrationsService.getRrbRegistration(id, user.bankId);
  }

  @Patch("rrb/:id/approve")
  async approveRrbRegistration(
    @Req() request: Request,
    @Param("id", ParseIntPipe) id: number,
  ) {
    const user =
      // await this.sessionAuthService.validateSSOSalesSupportOfficer(request);
      await this.sessionAuthService.validateSSO(request, SSO_ROLES.SOE);

    return this.registrationsService.approveRrbRegistration(
      id,
      user.bankId,
      user.id,
    );
  }

  @Patch("rrb/:id/reject")
  async rejectRrbRegistration(
    @Req() request: Request,
    @Param("id", ParseIntPipe) id: number,
    @Body("reason") reason: string,
  ) {
    // const user = await this.sessionAuthService.validateSSOSalesSupportOfficer(request);
    const user = await this.sessionAuthService.validateSSO(request, SSO_ROLES.SOE);

    return this.registrationsService.rejectRrbRegistration(
      id,
      user.bankId,
      user.id,
      reason,
    );
  }
}
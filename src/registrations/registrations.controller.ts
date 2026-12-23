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
import { apiSuccess } from "../common/utils/api-response.util.js";

@Controller("registrations")
export class RegistrationsController {
  constructor(
    private readonly registrationsService: RegistrationsService,
    private readonly sessionAuthService: SessionAuthService,
  ) { }

  @Post()
  async create(@Body() body: CreateRegistrationDto) {
    const response = await this.registrationsService.create(body);
    return apiSuccess("Registration Created", response)
  }

  @Get("rrb")
  async getRrbRegistrations(
    @Req() request: Request,
    @Query("page") page = "1",
    @Query("search") search = "",
    @Query("status") status?: string,
  ) {
    const user = await this.sessionAuthService.validateSSO(request, SSO_ROLES.SOE);

    const response = await this.registrationsService.getRrbRegistrations(
      user.bankId,
      Number(page),
      search,
      status,
    );
    return apiSuccess("Get all registrations", response);
  }

  @Get("rrb/:id")
  async getRrbRegistration(
    @Req() request: Request,
    @Param("id", ParseIntPipe) id: number,
  ) {
    const user = await this.sessionAuthService.validateSSO(request, SSO_ROLES.SOE);
    const response = await this.registrationsService.getRrbRegistration(id, user.bankId);
    return apiSuccess("Get RRB Registration", response)
  }

  @Patch("rrb/:id/approve")
  async approveRrbRegistration(
    @Req() request: Request,
    @Param("id", ParseIntPipe) id: number,
  ) {
    const user = await this.sessionAuthService.validateSSO(request, SSO_ROLES.SOE);
    await this.registrationsService.approveRrbRegistration(
      id,
      user.bankId,
      user.id,
    );
    return apiSuccess('Registration approved successfully')
  }

  @Patch("rrb/:id/reject")
  async rejectRrbRegistration(
    @Req() request: Request,
    @Param("id", ParseIntPipe) id: number,
    @Body("reason") reason: string,
  ) {
    const user = await this.sessionAuthService.validateSSO(request, SSO_ROLES.SOE);
    await this.registrationsService.rejectRrbRegistration(
      id,
      user.bankId,
      user.id,
      reason,
    );
    return apiSuccess('Registration rejected successfully')
  }
}
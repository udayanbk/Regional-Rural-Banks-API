
import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Req,
  UnauthorizedException,
} from "@nestjs/common";

import type { Request } from "express";

import { BanksService } from "./banks.service.js";
import { AuthService } from "../auth/auth.service.js";
import { apiSuccess } from "../common/utils/api-response.util.js";

@Controller("banks")
export class BanksController {
  constructor(
    private readonly banksService: BanksService,
    private readonly authService: AuthService,
  ) { }

  private getSessionToken(req: Request): string | null {
    const cookieHeader = req.headers.cookie;

    if (!cookieHeader) return null;

    const cookieName = this.authService.getCookieName();

    const cookie = cookieHeader
      .split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${cookieName}=`));

    if (!cookie) return null;

    return decodeURIComponent(
      cookie.substring(cookieName.length + 1),
    );
  }

  @Get()
  async getBanks() {
    const response = await this.banksService.getBanks();
    return apiSuccess('Get all banks', response)
  }

  @Get("branches/search")
  async searchBranches(
    @Req() request: Request,
    @Query("q") searchTerm: string,
  ) {
    const session = await this.authService.getSession(
      this.getSessionToken(request),
    );

    if (!session?.authenticated || !session?.user?.id) {
      throw new UnauthorizedException("Please login to continue.");
    }

    const searchData = await this.banksService.searchBranches(
      session?.user?.bankId,
      searchTerm ?? "",
    );
    return apiSuccess('Branch Search', searchData)
  }

  @Get(":bankId/branches")
  async getBranches(@Param("bankId", ParseIntPipe) bankId: number) {
    const response = await this.banksService.getBranches(bankId);
    return apiSuccess('Get Bank Branches', response);
  }

  @Get("branches/:branchId")
  async getBranchDetails(
    @Param("branchId", ParseIntPipe) branchId: number,
  ) {
    const response = await this.banksService.getBranchDetails(branchId);
    return apiSuccess("Get Branch Details", response)
  }

  @Get("public/branches/search")
  async searchBranchesForRegistration(
    @Query("bankId", ParseIntPipe) bankId: number,
    @Query("q") searchTerm: string,
  ) {
    const response = await this.banksService.searchBranchesForRegistration(
      bankId,
      searchTerm ?? "",
    );
    return apiSuccess("Search Branches For Registration", response)
  }
}


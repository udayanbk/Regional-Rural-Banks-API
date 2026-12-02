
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
  getBanks() {
    return this.banksService.getBanks();
  }

  // Authenticated branch autocomplete
  @Get("branches/search")
  async searchBranches(
    @Req() request: Request,
    @Query("q") searchTerm: string,
  ) {
    const session = await this.authService.getSession(
      this.getSessionToken(request),
    );

    if (!session.authenticated || !session.user) {
      throw new UnauthorizedException("Please login to continue.");
    }

    return this.banksService.searchBranches(
      session.user.bankId,
      searchTerm ?? "",
    );
  }

  @Get(":bankId/branches")
  getBranches(@Param("bankId", ParseIntPipe) bankId: number) {
    return this.banksService.getBranches(bankId);
  }

  @Get("branches/:branchId")
  getBranchDetails(
    @Param("branchId", ParseIntPipe) branchId: number,
  ) {
    return this.banksService.getBranchDetails(branchId);
  }

  // Public branch autocomplete for registration
@Get("public/branches/search")
searchBranchesForRegistration(
  @Query("bankId", ParseIntPipe) bankId: number,
  @Query("q") searchTerm: string,
) {
  return this.banksService.searchBranchesForRegistration(
    bankId,
    searchTerm ?? "",
  );
}
}

import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { createUserSchema } from '../users/dto/user.schemas';
import type { CreateUserDto } from '../users/dto/user.schemas';
import type { AuthContext } from './auth.types';
import { AuthService } from './auth.service';
import { CurrentAuth } from './decorators/current-auth.decorator';
import { Public } from './decorators/public.decorator';
import { loginSchema, switchOrganizationSchema } from './dto/auth.schemas';
import type { LoginDto, SwitchOrganizationDto } from './dto/auth.schemas';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  register(@Body(new ZodValidationPipe(createUserSchema)) dto: CreateUserDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(
    @Body(new ZodValidationPipe(loginSchema)) dto: LoginDto,
    @Req() req: Request,
  ) {
    return this.authService.login(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@CurrentAuth() auth: AuthContext) {
    return this.authService.logout(auth);
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  logoutAll(@CurrentAuth() auth: AuthContext) {
    return this.authService.logoutAll(auth);
  }

  @Get('me')
  me(@CurrentAuth() auth: AuthContext) {
    return this.authService.me(auth);
  }

  @Post('switch-organization')
  @HttpCode(HttpStatus.OK)
  switchOrganization(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodValidationPipe(switchOrganizationSchema))
    dto: SwitchOrganizationDto,
  ) {
    return this.authService.switchOrganization(auth, dto.organizationId);
  }
}

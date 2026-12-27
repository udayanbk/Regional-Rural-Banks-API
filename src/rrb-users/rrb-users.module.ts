import { Module } from '@nestjs/common';
import { RrbUsersController } from './rrb-users.controller.js';
import { RrbUsersService } from './rrb-users.service.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [AuthModule],
  controllers: [RrbUsersController],
  providers: [RrbUsersService],
  exports: [RrbUsersService],
})
export class RrbUsersModule {}
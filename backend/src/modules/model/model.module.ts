import { Module } from "@nestjs/common";

import { AdminModule } from "../admin/admin.module";
import { AuthModule } from "../auth/auth.module";
import { ModelController } from "./model.controller";
import { AdminModelController } from "./admin-model.controller";
import { ModelService } from "./model.service";

@Module({
  imports: [AuthModule, AdminModule],
  controllers: [ModelController, AdminModelController],
  providers: [ModelService],
  exports: [ModelService],
})
export class ModelModule {}
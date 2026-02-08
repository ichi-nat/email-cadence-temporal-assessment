import { Module } from "@nestjs/common";
import { CadencesController } from "./cadences.controller";
import { CadencesService } from "./cadences.service";
import { StepsArrayValidator } from "./dto/steps.validator";

@Module({
  controllers: [CadencesController],
  providers: [CadencesService, StepsArrayValidator],
  exports: [CadencesService],
})
export class CadencesModule {}

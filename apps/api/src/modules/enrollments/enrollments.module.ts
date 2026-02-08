import { Module } from "@nestjs/common";
import { EnrollmentsController } from "./enrollments.controller";
import { EnrollmentsService } from "./enrollments.service";
import { StepsArrayValidator } from "./dto/steps.validator";
import { CadencesModule } from "../cadences/cadences.module";
import { TemporalModule } from "../temporal/temporal.module";

@Module({
  imports: [CadencesModule, TemporalModule],
  controllers: [EnrollmentsController],
  providers: [EnrollmentsService, StepsArrayValidator],
})
export class EnrollmentsModule {}

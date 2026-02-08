import { Module } from "@nestjs/common";
import { CadencesModule } from "./cadences/cadences.module";
import { TemporalModule } from "./temporal/temporal.module";
import { EnrollmentsModule } from "./enrollments/enrollments.module";

@Module({
  imports: [CadencesModule, TemporalModule, EnrollmentsModule],
})
export class AppModule {}

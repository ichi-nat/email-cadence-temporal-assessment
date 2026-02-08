import { Module } from "@nestjs/common";
import { TemporalService } from "./temporal.service";

@Module({
  providers: [
    {
      provide: "TEMPORAL_CONFIG",
      useValue: {
        address: process.env.TEMPORAL_ADDRESS ?? "localhost:7233",
        namespace: process.env.TEMPORAL_NAMESPACE ?? "default",
      },
    },
    TemporalService,
  ],
  exports: [TemporalService],
})
export class TemporalModule {}

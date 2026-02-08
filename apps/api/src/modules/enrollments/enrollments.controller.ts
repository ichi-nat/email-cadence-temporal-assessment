import { Body, Controller, Get, Inject, Param, Post } from "@nestjs/common";
import { EnrollmentsService } from "./enrollments.service";
import { CreateEnrollmentDto, UpdateCadenceStepsDto } from "./dto";

@Controller("enrollments")
export class EnrollmentsController {
  constructor(@Inject(EnrollmentsService) private readonly enrollments: EnrollmentsService) {}

  @Post()
  async create(@Body() dto: CreateEnrollmentDto) {
    const record = await this.enrollments.createEnrollment(dto);
    return { id: record.id };
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.enrollments.getEnrollment(id);
  }

  @Post(":id/update-cadence")
  updateCadence(@Param("id") id: string, @Body() dto: UpdateCadenceStepsDto) {
    return this.enrollments.updateCadenceSteps(id, dto.steps);
  }
}

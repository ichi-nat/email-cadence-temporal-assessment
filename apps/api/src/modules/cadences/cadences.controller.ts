import { Body, Controller, Get, Inject, Param, Post, Put } from "@nestjs/common";
import type { CadencePayload } from "@repo/contracts";
import { CadencesService } from "./cadences.service";
import { CreateCadenceDto, UpdateCadenceDto } from "./dto";

@Controller("cadences")
export class CadencesController {
  constructor(@Inject(CadencesService) private readonly cadences: CadencesService) {}

  @Post()
  create(@Body() dto: CreateCadenceDto): CadencePayload {
    return this.cadences.create(dto);
  }

  @Get(":id")
  get(@Param("id") id: string): CadencePayload {
    return this.cadences.getOrThrow(id);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() dto: UpdateCadenceDto): CadencePayload {
    return this.cadences.update(id, dto);
  }
}

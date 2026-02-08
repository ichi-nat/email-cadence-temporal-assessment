import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { CadencePayload, CadenceStep } from "@repo/contracts";

@Injectable()
export class CadencesService {
  private readonly cadences = new Map<string, CadencePayload>();

  create(cadence: CadencePayload): CadencePayload {
    if (this.cadences.has(cadence.id)) {
      throw new BadRequestException(`Cadence "${cadence.id}" already exists`);
    }
    this.cadences.set(cadence.id, cadence);
    return cadence;
  }

  getOrThrow(id: string): CadencePayload {
    const cadence = this.cadences.get(id);
    if (!cadence) throw new NotFoundException("Cadence not found");
    return cadence;
  }

  update(id: string, patch: { name: string; steps: CadenceStep[] }): CadencePayload {
    this.getOrThrow(id);
    const updated: CadencePayload = { id, name: patch.name, steps: patch.steps };
    this.cadences.set(id, updated);
    return updated;
  }
}

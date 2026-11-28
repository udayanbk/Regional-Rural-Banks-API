import { Test, TestingModule } from '@nestjs/testing';
import { SpApplicationsService } from './sp-applications.service.js';

describe('SpApplicationsService', () => {
  let service: SpApplicationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SpApplicationsService],
    }).compile();

    service = module.get<SpApplicationsService>(SpApplicationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

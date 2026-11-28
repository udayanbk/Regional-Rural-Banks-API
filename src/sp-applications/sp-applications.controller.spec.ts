import { Test, TestingModule } from '@nestjs/testing';
import { SpApplicationsController } from './sp-applications.controller.js';

describe('SpApplicationsController', () => {
  let controller: SpApplicationsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SpApplicationsController],
    }).compile();

    controller = module.get<SpApplicationsController>(SpApplicationsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

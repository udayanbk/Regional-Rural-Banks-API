import {
    IsBoolean,
    IsInt,
    IsIn,
    Max,
    Min,
} from 'class-validator';

export class TrainingUpdateDto {
    @IsInt({
        message: 'Application ID is required'
    })
    @Min(1,{
        message: 'Valid Application ID is required'
    })
    applicationId: number;

    @IsBoolean({
        message: 'Please select whether the training payment is completed.',
    })
    trainingPayment: boolean;

    @IsInt({
        message: 'Submit Valid completed training hours.',
    })
    @Min(0, {
        message: 'Submit Valid completed training hours..',
    })
    @Max(100, {
        message: 'Completed training hours cannot exceed 100.',
    })
    trainingHrsCompleted: number;

    @IsIn(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'], {
        message: 'Please select a valid training status.',
    })
    trainingStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
}
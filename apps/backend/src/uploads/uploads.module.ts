import { Module } from '@nestjs/common';
import { UploadsController } from './uploads.controller';
import { LocalStorageProvider } from './local-storage.provider';
import { STORAGE_PROVIDER } from './storage.types';

@Module({
  controllers: [UploadsController],
  providers: [
    {
      provide: STORAGE_PROVIDER,
      useClass: LocalStorageProvider,
    },
  ],
  exports: [STORAGE_PROVIDER],
})
export class UploadsModule {}

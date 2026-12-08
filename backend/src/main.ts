import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = configureApp(app);
  const port = Number(configService.get<string>('PORT')) || 4000;
  await app.listen(port);
}
bootstrap();

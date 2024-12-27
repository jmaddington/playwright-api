import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import * as dotenv from 'dotenv';

// Load environment variables before anything else
dotenv.config();

// Declare global type for TypeScript
declare global {
  var SWAGGER_DOCS: any;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle('Playwright API')
    .setDescription('REST API for controlling browser automation with Playwright')
    .setVersion('1.0')
    .addTag('Browser Control')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  
  // Store Swagger JSON globally for markdown generation
  global.SWAGGER_DOCS = document;
  
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT || 9342;
  await app.listen(port);
  console.log(`Server is running on port ${port}`);
}
bootstrap();

import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from '../src/app.module';
import { AppService } from '../src/app.service';
import { convertSwaggerToMarkdown } from '../src/swagger-to-markdown';
import { SchemaObject, ReferenceObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';

function isSchemaObject(schema: SchemaObject | ReferenceObject): schema is SchemaObject {
  return !('$ref' in schema);
}

async function generateDocs() {
  console.log('Starting documentation generation...');
  
  try {
    // Set temporary environment variables for documentation generation
    process.env.BROWSERLESS_TOKEN = 'dummy-token';
    process.env.BROWSERLESS_ENDPOINT = 'wss://dummy-endpoint';

    // Create a standalone application with custom provider
    console.log('Creating NestJS application...');
    const app = await NestFactory.create(AppModule, {
      logger: ['error', 'warn'] // Only show errors and warnings
    });

    // Configure Swagger
    console.log('Configuring Swagger...');
    const config = new DocumentBuilder()
      .setTitle('Playwright API')
      .setDescription('REST API for controlling Playwright browser automation')
      .setVersion('1.0')
      .addApiKey({ type: 'apiKey', in: 'header', name: 'x-api-key' }, 'x-api-key')
      .build();

    // Generate Swagger document with extraModels
    console.log('Generating Swagger document...');
    const document = SwaggerModule.createDocument(app, config, {
      extraModels: [], // Swagger will automatically find all models
      deepScanRoutes: true,
      ignoreGlobalPrefix: true
    });
    
    // Debug: Log the document structure
    console.log('Swagger document generated with paths:', Object.keys(document.paths));
    console.log('Available schemas:', Object.keys(document.components?.schemas || {}));
    
    // Convert to markdown using the same converter as /docs/markdown
    console.log('Converting to markdown...');
    const markdown = convertSwaggerToMarkdown(document);
    
    // Debug: Check markdown content
    if (!markdown) {
      throw new Error('Markdown conversion returned empty content');
    }
    console.log(`Markdown generated (${markdown.length} characters)`);
    
    // Add schema definitions to the markdown
    let finalMarkdown = markdown;
    if (document.components?.schemas) {
      finalMarkdown += '\n\n## Data Types\n\n';
      for (const [name, schema] of Object.entries(document.components.schemas)) {
        finalMarkdown += `### ${name}\n\n`;
        if (isSchemaObject(schema) && schema.type === 'object' && schema.properties) {
          finalMarkdown += '| Property | Type | Description | Required |\n';
          finalMarkdown += '| -------- | ---- | ----------- | -------- |\n';
          for (const [propName, prop] of Object.entries(schema.properties)) {
            const required = schema.required?.includes(propName) ? 'Yes' : 'No';
            const description = isSchemaObject(prop) ? prop.description || '' : '';
            const type = isSchemaObject(prop) 
              ? prop.type || (prop.enum ? `enum: ${prop.enum.join(', ')}` : 'any')
              : 'reference';
            finalMarkdown += `| ${propName} | ${type} | ${description} | ${required} |\n`;
          }
          finalMarkdown += '\n';
        } else if (isSchemaObject(schema)) {
          finalMarkdown += `Type: ${schema.type}\n\n`;
        }
      }
    }
    
    // Ensure we're writing to the correct location
    const outputPath = path.resolve(process.cwd(), 'API_DOC.md');
    console.log(`Writing to file: ${outputPath}`);
    
    // Write to file
    fs.writeFileSync(outputPath, finalMarkdown, 'utf8');
    
    // Verify file was written
    if (fs.existsSync(outputPath)) {
      const stats = fs.statSync(outputPath);
      console.log(`File written successfully (${stats.size} bytes)`);
    } else {
      throw new Error('File was not created');
    }
    
    // Close the application
    await app.close();
    console.log('Documentation generation completed successfully');

    // Clean up environment variables
    delete process.env.BROWSERLESS_TOKEN;
    delete process.env.BROWSERLESS_ENDPOINT;
  } catch (error) {
    console.error('Error during documentation generation:', error);
    throw error;
  }
}

// Run with full error handling
generateDocs().catch(error => {
  console.error('Documentation generation failed:', error);
  process.exit(1);
}); 
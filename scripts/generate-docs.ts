import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as fs from 'fs';
import * as path from 'path';
import { AppModule } from '../src/app.module';
import { convertSwaggerToMarkdown } from '../src/swagger-to-markdown';
import { SchemaObject, ReferenceObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';

interface SwaggerDocument {
  info: {
    title: string;
    description: string;
    version: string;
  };
  components?: {
    schemas?: Record<string, SchemaObject | ReferenceObject>;
    securitySchemes?: Record<string, any>;
  };
  paths: Record<string, any>;
}

function isSchemaObject(schema: SchemaObject | ReferenceObject): schema is SchemaObject {
  return !('$ref' in schema);
}

function isReferenceObject(obj: any): obj is ReferenceObject {
  return obj && typeof obj === 'object' && '$ref' in obj;
}

function resolveSchemaRef(ref: string, components: SwaggerDocument['components']): SchemaObject | null {
  // Remove the #/components/schemas/ prefix
  const schemaName = ref.replace('#/components/schemas/', '');
  const schema = components?.schemas?.[schemaName];
  if (!schema) return null;
  
  // If it's already a SchemaObject, return it
  if (isSchemaObject(schema)) return schema;
  
  // If it's a reference, try to resolve it
  if (isReferenceObject(schema)) {
    return resolveSchemaRef(schema.$ref, components);
  }
  
  return null;
}

function generateSchemaMarkdown(document: SwaggerDocument): string {
  let markdown = '\n## Data Types\n\n';
  
  if (!document.components?.schemas) {
    return markdown;
  }

  for (const [name, schema] of Object.entries(document.components.schemas)) {
    markdown += `### ${name}\n\n`;
    
    // If it's a reference, resolve it
    const resolvedSchema = isSchemaObject(schema) ? schema : resolveSchemaRef(schema.$ref, document.components);
    if (!resolvedSchema) {
      console.warn(`Could not resolve schema for ${name}`);
      continue;
    }

    if (resolvedSchema.type === 'object' && resolvedSchema.properties) {
      markdown += '| Property | Type | Description | Required |\n';
      markdown += '| -------- | ---- | ----------- | -------- |\n';
      for (const [propName, propSchema] of Object.entries(resolvedSchema.properties)) {
        const required = resolvedSchema.required?.includes(propName) ? 'Yes' : 'No';
        
        // Handle property directly since we know it's from Swagger
        const prop = propSchema as SchemaObject;
        const description = prop.description || '';
        let type = prop.type || '';
        
        if (prop.enum) {
          type = `enum: ${prop.enum.join(', ')}`;
        }

        markdown += `| ${propName} | ${type} | ${description} | ${required} |\n`;
      }
      markdown += '\n';
    } else {
      markdown += `Type: ${resolvedSchema.type}\n\n`;
      if (resolvedSchema.enum) {
        markdown += `Values: ${resolvedSchema.enum.join(', ')}\n\n`;
      }
    }
  }

  return markdown;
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
    }) as SwaggerDocument;
    
    // Debug: Log the document structure
    console.log('Swagger document generated with paths:', Object.keys(document.paths));
    console.log('Available schemas:', Object.keys(document.components?.schemas || {}));
    
    // Debug schema details
    if (document.components?.schemas?.ClickElementDto) {
      console.log('ClickElementDto schema:', JSON.stringify(document.components.schemas.ClickElementDto, null, 2));
    }
    
    // Convert to markdown
    console.log('Converting to markdown...');
    let markdown = convertSwaggerToMarkdown(document);
    
    // Debug: Check markdown content
    if (!markdown) {
      throw new Error('Markdown conversion returned empty content');
    }
    console.log(`Markdown generated (${markdown.length} characters)`);
    
    // Add schema definitions
    markdown += generateSchemaMarkdown(document);
    
    // Ensure we're writing to the correct location
    const outputPath = path.resolve(process.cwd(), 'API_DOC.md');
    console.log(`Writing to file: ${outputPath}`);
    
    // Write to file
    fs.writeFileSync(outputPath, markdown, 'utf8');
    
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
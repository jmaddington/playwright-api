interface SwaggerOperation {
  summary?: string;
  description?: string;
  parameters?: any[];
  requestBody?: {
    content: {
      'application/json': {
        schema: any;
      };
    };
  };
  responses?: Record<string, { description: string }>;
}

export function convertSwaggerToMarkdown(document: any): string {
  let markdown = `# ${document.info.title}\n\n`;
  markdown += `${document.info.description}\n\n`;
  markdown += `Version: ${document.info.version}\n\n`;

  // Add authentication section if API key is used
  if (document.components?.securitySchemes?.['x-api-key']) {
    markdown += `## Authentication\n\n`;
    markdown += `API key authentication can be enabled by setting the \`API_KEY\` environment variable.\n`;
    markdown += `When enabled, all requests must include the \`x-api-key\` header with a valid API key.\n\n`;
    markdown += `- If \`API_KEY\` is not set: No authentication required\n`;
    markdown += `- If \`API_KEY\` is set but empty: Authentication required but no valid keys\n`;
    markdown += `- If \`API_KEY\` contains values: Authentication required with valid keys from the comma-separated list\n\n`;
  }

  // Add endpoints section
  markdown += `## Endpoints\n\n`;
  for (const [path, methods] of Object.entries(document.paths)) {
    for (const [method, operation] of Object.entries(methods as Record<string, SwaggerOperation>)) {
      markdown += `### ${operation.summary || 'Untitled'}\n\n`;
      markdown += `\`${method.toUpperCase()} ${path}\`\n\n`;

      if (operation.description) {
        markdown += `${operation.description}\n\n`;
      }

      // Parameters
      const allParams = [...(operation.parameters || [])];
      if (allParams.length > 0) {
        markdown += `#### Parameters\n\n`;
        markdown += `| Name | Located in | Description | Required | Schema |\n`;
        markdown += `| ---- | ---------- | ----------- | -------- | ------ |\n`;
        for (const param of allParams) {
          markdown += `| ${param.name} | ${param.in} | ${param.description || ''} | ${param.required ? 'Yes' : 'No'} | ${param.schema?.type || 'object'} |\n`;
        }
        markdown += `\n`;
      }

      // Request Body
      if (operation.requestBody) {
        markdown += `#### Request Body\n\n`;
        const content = operation.requestBody.content['application/json'];
        if (content?.schema) {
          markdown += `\`\`\`json\n${JSON.stringify(content.schema, null, 2)}\n\`\`\`\n\n`;
        }
      }

      // Responses
      if (operation.responses) {
        markdown += `#### Responses\n\n`;
        markdown += `| Code | Description |\n`;
        markdown += `| ---- | ----------- |\n`;
        for (const [code, response] of Object.entries(operation.responses)) {
          markdown += `| ${code} | ${response.description} |\n`;
        }
        markdown += `\n`;
      }
    }
  }

  return markdown;
} 
export function convertSwaggerToMarkdown(swagger: any): string {
  let markdown = `# ${swagger.info.title}\n\n`;
  
  // Add description
  if (swagger.info.description) {
    markdown += `${swagger.info.description}\n\n`;
  }
  
  // Add version
  markdown += `Version: ${swagger.info.version}\n\n`;
  
  // Add base URL if exists
  if (swagger.servers && swagger.servers.length > 0) {
    markdown += `Base URL: ${swagger.servers[0].url}\n\n`;
  }

  // Group endpoints by tags
  const pathsByTag: { [key: string]: any[] } = {};
  
  for (const path in swagger.paths) {
    for (const method in swagger.paths[path]) {
      const endpoint = swagger.paths[path][method];
      const tag = endpoint.tags?.[0] || 'Default';
      
      if (!pathsByTag[tag]) {
        pathsByTag[tag] = [];
      }
      
      pathsByTag[tag].push({
        path,
        method: method.toUpperCase(),
        ...endpoint
      });
    }
  }

  // Generate markdown for each tag
  for (const tag in pathsByTag) {
    markdown += `## ${tag}\n\n`;
    
    for (const endpoint of pathsByTag[tag]) {
      markdown += `### ${endpoint.summary || endpoint.path}\n\n`;
      markdown += `\`${endpoint.method} ${endpoint.path}\`\n\n`;
      
      if (endpoint.description) {
        markdown += `${endpoint.description}\n\n`;
      }

      // Parameters
      if (endpoint.parameters?.length > 0) {
        markdown += `#### Parameters\n\n`;
        markdown += `| Name | Located in | Description | Required | Schema |\n`;
        markdown += `| ---- | ---------- | ----------- | -------- | ------ |\n`;
        
        for (const param of endpoint.parameters) {
          markdown += `| ${param.name} | ${param.in} | ${param.description || ''} | ${param.required ? 'Yes' : 'No'} | ${param.schema?.type || ''} |\n`;
        }
        markdown += `\n`;
      }

      // Request body
      if (endpoint.requestBody) {
        markdown += `#### Request Body\n\n`;
        const content = endpoint.requestBody.content['application/json'];
        if (content?.schema) {
          markdown += `\`\`\`json\n${JSON.stringify(content.schema, null, 2)}\n\`\`\`\n\n`;
        }
      }

      // Responses
      if (endpoint.responses) {
        markdown += `#### Responses\n\n`;
        markdown += `| Code | Description |\n`;
        markdown += `| ---- | ----------- |\n`;
        
        for (const code in endpoint.responses) {
          const response = endpoint.responses[code];
          markdown += `| ${code} | ${response.description || ''} |\n`;
        }
        markdown += `\n`;
      }
    }
  }

  return markdown;
} 
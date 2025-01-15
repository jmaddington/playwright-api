import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import * as dotenv from 'dotenv';
dotenv.config();

@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly validApiKeys: Set<string>;
  private readonly isApiKeyRequired: boolean;

  constructor() {
    const apiKeys = process.env.API_KEY;
    
    // If API_KEY is set but empty, require authentication but have no valid keys
    // If API_KEY is not set, don't require authentication
    this.isApiKeyRequired = apiKeys !== undefined;
    
    // Create a set of valid API keys from the CSV list
    this.validApiKeys = new Set(
      apiKeys?.split(',').map(key => key.trim()).filter(key => key) || []
    );
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const apiKey = request.header('x-api-key');
    // If API_KEY is not set, allow all requests
    if (!this.isApiKeyRequired) {
      return true;
    }

    

    // If API_KEY is set (even if empty), require the header
    if (!apiKey) {
      throw new UnauthorizedException('API key is required');
    }

    // Check if the provided key is valid
    if (!this.validApiKeys.has(apiKey)) {
      throw new UnauthorizedException('Invalid API key');
    }

    return true;
  }
} 
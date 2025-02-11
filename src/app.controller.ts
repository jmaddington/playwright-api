import { Controller, Get, Post, Body, Query, Param, Res, UseGuards, Delete } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiExcludeEndpoint, ApiHeader } from '@nestjs/swagger';
import { AppService } from './app.service';
import { DOMSearchQuery } from './app.types';
import {
  CreateSessionDto,
  SessionResponseDto,
  GotoUrlDto,
  DOMSearchDto,
  TypeTextDto,
  ClickElementDto,
  SuccessResponseDto,
  KeyPressDto
} from './app.dto';
import { convertSwaggerToMarkdown } from './swagger-to-markdown';
import { ApiKeyGuard } from './api-key.guard';

@ApiTags('Browser Control')
@UseGuards(ApiKeyGuard)
@ApiHeader({
  name: 'x-api-key',
  description: 'API Key for authentication (required if API_KEY environment variable is set)',
  required: false
})
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('/docs/markdown')
  @ApiExcludeEndpoint()
  async getMarkdownDocs(@Res() res: Response) {
    // Get the Swagger JSON from the app
    const swaggerJson = (global as any).SWAGGER_DOCS;
    
    // Convert to markdown using our custom converter
    const markdown = convertSwaggerToMarkdown(swaggerJson);
    
    // Set headers for markdown download
    res.setHeader('Content-Type', 'text/markdown');
    res.setHeader('Content-Disposition', 'attachment; filename=api-docs.md');
    
    res.send(markdown);
  }

  @Get('/sessions')
  @ApiOperation({ summary: 'Get all active browser sessions' })
  @ApiResponse({ status: 200, description: 'List of all sessions', type: [SessionResponseDto] })
  getSessions() {
    return this.appService.getSessions();
  }

  @Post('/session/new')
  @ApiOperation({ summary: 'Create a new browser session' })
  @ApiBody({ type: CreateSessionDto })
  @ApiResponse({ status: 201, description: 'Session created successfully', type: SessionResponseDto })
  createSession(@Body() body: CreateSessionDto) {
    return this.appService.createSession(body.name);
  }

  @Get('/session/new')
  @ApiOperation({ summary: 'Create a new browser session with optional name' })
  @ApiResponse({ status: 201, description: 'Session created successfully', type: SessionResponseDto })
  createSessionGet(@Query('name') name?: string) {
    return this.appService.createSession(name || `Session ${Date.now()}`);
  }

  @Post('/session/:id/goto')
  @ApiOperation({ summary: 'Navigate to a URL in the specified session' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiBody({ type: GotoUrlDto })
  @ApiResponse({ status: 200, description: 'Navigation successful', type: SuccessResponseDto })
  async gotoUrlPost(
    @Param('id') id: string,
    @Body() body: GotoUrlDto
  ) {
    await this.appService.gotoUrl(id, body.url);
    return { success: true };
  }

  @Get('/session/:id/goto')
  @ApiOperation({ summary: 'Navigate to a URL in the specified session' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiResponse({ status: 200, description: 'Navigation successful', type: SuccessResponseDto })
  async gotoUrlGet(
    @Param('id') id: string,
    @Query('url') url: string
  ) {
    await this.appService.gotoUrl(id, url);
    return { success: true };
  }

  @Get('/session/:id/screenshot')
  @ApiOperation({ summary: 'Take a screenshot of the current page' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiResponse({ status: 200, description: 'Screenshot taken successfully', content: { 'image/png': {} } })
  async getScreenshot(
    @Param('id') id: string,
    @Res() res: Response
  ) {
    const screenshot = await this.appService.takeScreenshot(id);
    res.set('Content-Type', 'image/png');
    res.send(screenshot);
  }

  @Get('/session/:id/dom')
  @ApiOperation({ summary: 'Get the current page DOM' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiResponse({ status: 200, description: 'DOM content', content: { 'text/html': {} } })
  async getDom(
    @Param('id') id: string,
    @Res() res: Response
  ) {
    const html = await this.appService.getDom(id);
    res.set('Content-Type', 'text/html');
    res.send(html);
  }
  @Get('/session/:id/fulldom')
  @ApiOperation({ summary: 'Get the current page DOM' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiResponse({ status: 200, description: 'DOM content', content: { 'text/html': {} } })
  async getFullDom(
    @Param('id') id: string,
    @Res() res: Response
  ) {
    const html = await this.appService.getDom(id , true );
    res.set('Content-Type', 'text/html');
    res.send(html);
  }
  @Post('/session/:id/search')
  @ApiOperation({ summary: 'Search for elements in the DOM' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiBody({ type: DOMSearchDto })
  @ApiResponse({ status: 200, description: 'Search results' })
  async searchDom(
    @Param('id') id: string,
    @Body() query: DOMSearchDto
  ) {
    return await this.appService.searchDom(id, query);
  }

  @Post('/session/:id/type')
  @ApiOperation({ summary: 'Type text into an element' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiBody({ type: TypeTextDto })
  @ApiResponse({ status: 200, description: 'Text typed successfully', type: SuccessResponseDto })
  async typeText(
    @Param('id') id: string,
    @Body() body: TypeTextDto
  ) {
    await this.appService.typeText(id, body.selector, body.text);
    return { success: true };
  }

  @Post('/session/:id/click')
  @ApiOperation({ summary: 'Click an element or coordinates on the page' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiBody({ 
    type: ClickElementDto,
    description: 'Either provide a selector to click an element, or x,y coordinates to click a specific point'
  })
  @ApiResponse({ status: 200, description: 'Click performed successfully', type: SuccessResponseDto })
  async clickElement(
    @Param('id') id: string,
    @Body() body: ClickElementDto
  ) {
    await this.appService.clickElement(id, body.selector, body.x, body.y);
    return { success: true };
  }

  @Post('/session/:id/keepalive')
  @ApiOperation({ summary: 'Keep a browser session alive' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiResponse({ status: 200, description: 'Session kept alive successfully', type: SuccessResponseDto })
  async keepAlive(
    @Param('id') id: string
  ) {
    await this.appService.keepAlive(id);
    return { success: true };
  }

  @Delete('/session/:id')
  @ApiOperation({ summary: 'Close and remove a browser session' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiResponse({ status: 200, description: 'Session closed successfully', type: SuccessResponseDto })
  async closeSession(
    @Param('id') id: string
  ) {
    await this.appService.closeSession(id);
    return { success: true };
  }

  @Post('/session/:id/press')
  @ApiOperation({ summary: 'Press a keyboard key' })
  @ApiParam({ name: 'id', description: 'Session ID' })
  @ApiBody({ type: KeyPressDto })
  @ApiResponse({ status: 200, description: 'Key pressed successfully', type: SuccessResponseDto })
  async pressKey(
    @Param('id') id: string,
    @Body() body: KeyPressDto
  ) {
    await this.appService.pressKey(id, body.keypress);
    return { success: true };
  }
}

import { Controller, Get, Post, Body, Query, Param, Res } from '@nestjs/common';
import { Response } from 'express';
import { AppService } from './app.service';
import { DOMSearchQuery } from './app.types';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('/sessions')
  getSessions() {
    return this.appService.getSessions();
  }

  @Post('/session/new')
  createSession(@Body() body: { name: string }) {
    return this.appService.createSession(body.name);
  }

  @Get('/session/new')
  createSessionGet(@Query('name') name?: string) {
    return this.appService.createSession(name || `Session ${Date.now()}`);
  }

  @Post('/session/:id/goto')
  async gotoUrlPost(
    @Param('id') id: string,
    @Body() body: { url: string }
  ) {
    await this.appService.gotoUrl(id, body.url);
    return { success: true };
  }

  @Get('/session/:id/goto')
  async gotoUrlGet(
    @Param('id') id: string,
    @Query('url') url: string
  ) {
    await this.appService.gotoUrl(id, url);
    return { success: true };
  }

  @Get('/session/:id/screenshot')
  async getScreenshot(
    @Param('id') id: string,
    @Res() res: Response
  ) {
    const screenshot = await this.appService.takeScreenshot(id);
    res.set('Content-Type', 'image/png');
    res.send(screenshot);
  }

  @Get('/session/:id/dom')
  async getDom(
    @Param('id') id: string,
    @Res() res: Response
  ) {
    const html = await this.appService.getDom(id);
    res.set('Content-Type', 'text/html');
    res.send(html);
  }

  @Post('/session/:id/search')
  async searchDom(
    @Param('id') id: string,
    @Body() query: DOMSearchQuery
  ) {
    return await this.appService.searchDom(id, query);
  }

  @Post('/session/:id/type')
  async typeText(
    @Param('id') id: string,
    @Body() body: { selector: string; text: string }
  ) {
    await this.appService.typeText(id, body.selector, body.text);
    return { success: true };
  }

  @Post('/session/:id/click')
  async clickElement(
    @Param('id') id: string,
    @Body() body: { selector: string }
  ) {
    await this.appService.clickElement(id, body.selector);
    return { success: true };
  }
}

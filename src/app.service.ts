import { Injectable, NotFoundException, BadRequestException, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { chromium } from 'playwright-core';
import { Session, SessionPublic, DOMSearchQuery } from './app.types';
import { v4 as uuidv4 } from 'uuid';
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
@Injectable()
export class AppService implements OnModuleInit, OnModuleDestroy {
  private logger = new Logger(AppService.name);
  private browser: Awaited<ReturnType<typeof chromium.connectOverCDP>>;
  private sessions: Map<string, Session> = new Map();
  private isConnected = false;
  private healthCheckInterval: NodeJS.Timeout;
  private readonly HEALTH_CHECK_INTERVAL = 15000; // 15 seconds
  private sessionLock: Map<string, boolean> = new Map();
  constructor() {
    this.validateEnvironmentVariables();
  }
  async getSessionLock(sessionId: string): Promise<boolean> {
    while (this.sessionLock.has(sessionId)) { 
      await sleep( (Math.random() * 100 ) + 10 );
    }
    this.sessionLock.set(sessionId, true);
    return true;
  }
  async releaseSessionLock(sessionId: string): Promise<void> {
    this.sessionLock.delete(sessionId);
  }

  protected validateEnvironmentVariables() {
    const { BROWSERLESS_TOKEN, BROWSERLESS_ENDPOINT , WS_ENDPOINT } = process.env;
    if (WS_ENDPOINT) {
      console.log('Using custom WS_ENDPOINT:', WS_ENDPOINT);
      return;
    }
    
    if (!BROWSERLESS_TOKEN) {
      throw new Error('BROWSERLESS_TOKEN environment variable is not set');
    }
    
    if (!BROWSERLESS_ENDPOINT) {
      throw new Error('BROWSERLESS_ENDPOINT environment variable is not set');
    }
  }

  async onModuleInit() {
    await this.setupBrowser();
    this.startHealthCheck();
  }

  async onModuleDestroy() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    await this.cleanup();
  }

  private startHealthCheck() {
    this.healthCheckInterval = setInterval(async () => {
      /*console.log(`Running health check on ${this.sessions.size} sessions...`);
      const deadSessions: string[] = [];

      for (const [sessionId, session] of this.sessions.entries()) {
        try {
          // Try to evaluate a simple expression to check if the page is still responsive
          await session.page.evaluate(() => true).catch(async (error) => {
            console.error(`Session ${sessionId} health check failed:`, error);
            deadSessions.push(sessionId);
          });
        } catch (error) {
          console.error(`Error checking session ${sessionId}:`, error);
          deadSessions.push(sessionId);
        }
      }

      // Clean up dead sessions
      for (const sessionId of deadSessions) {
        const session = this.sessions.get(sessionId);
        if (session) {
          try {
            await session.page.close().catch(() => {});
            await session.context.close().catch(() => {});
          } catch (error) {
            console.error(`Error cleaning up session ${sessionId}:`, error);
          } finally {
            this.sessions.delete(sessionId);
            console.log(`Removed dead session: ${sessionId}`);
          }
        }
      } */
    }, this.HEALTH_CHECK_INTERVAL);
  }

  private async setupBrowser() {
    try {
      const { BROWSERLESS_TOKEN, BROWSERLESS_ENDPOINT , WS_ENDPOINT } = process.env;
      
      
      const queryParams = new URLSearchParams({
        token: BROWSERLESS_TOKEN,
        timeout: '600000000'
      }).toString();

      const wsEndpoint = WS_ENDPOINT ? WS_ENDPOINT : `${BROWSERLESS_ENDPOINT}?${queryParams}`;
      console.log('Connecting to browserless at:', wsEndpoint);
      
      this.browser = await chromium.connectOverCDP(wsEndpoint);
      this.isConnected = true;
      console.log('Successfully connected to browserless');

      // Handle disconnection
      this.browser.on('disconnected', async () => {
        console.log('Browser disconnected, attempting to reconnect...');
        this.isConnected = false;
        await this.setupBrowser();
      });

    } catch (error) {
      console.error('Failed to setup browser:', error);
      this.isConnected = false;
      throw error;
    }
  }

  private async cleanup() {
    try {
      this.logger.error('Cleaning up...');
      return;
      // Clean up all sessions
      for (const session of this.sessions.values()) {
        await session.page.close().catch(() => {});
        await session.context.close().catch(() => {});
      }
      this.sessions.clear();

      // Close browser
      if (this.browser) {
        await this.browser.close().catch(() => {});
      }
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  private async ensureBrowserConnection() {
    if (!this.isConnected) {
      await this.setupBrowser();
    }
  }

  private async updateLastUrl(session: Session): Promise<void> {
    session.lastUrl = await session.page.url();
  }

  getSessions(): SessionPublic[] {
    return Array.from(this.sessions.values()).map(({ id, name, lastUrl }) => ({ id, name, lastUrl }));
  }

  async createSession(name: string): Promise<SessionPublic> {
    await this.ensureBrowserConnection();
    
    const id = uuidv4();
    const context = await this.browser.newContext();
    const page = await context.newPage();
    
    // Set default timeouts
    await page.setDefaultTimeout(60000); // 60 seconds
    await page.setDefaultNavigationTimeout(60000);
    
    const session: Session = {
      id,
      name,
      context,
      page,
      lastUrl: 'about:blank'
    };

    this.sessions.set(id, session);
    return { id, name, lastUrl: session.lastUrl };
  }

  async gotoUrl(sessionId: string, url: string): Promise<void> {
    await this.ensureBrowserConnection();
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    await session.page.goto(url, {
      waitUntil: 'load',
      timeout: 60000
    });
    await sleep(1000);
    await this.updateLastUrl(session);
  }

  async takeScreenshot(sessionId: string): Promise<Buffer> {
    await this.ensureBrowserConnection();
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    await this.updateLastUrl(session);
    return await session.page.screenshot({ type: 'png' });
  }

  minifyDom(data: string): string {
    const removeTags = ( tag , data ) => {
      return data.replace( new RegExp( '<' + tag + '[^>]*>[^<]*</' + tag + '[^>]*>', 'gi' ), '' ).replace( new RegExp( '<' + tag + '[^>]*>', 'gi' ), '' ).replace( new RegExp( '</' + tag + '[^>]*>', 'gi' ), '' );
    }
    const removeHiddenTags = ( tag ,  data ) => {
      data.replace( /"[^"]*base64[^"]*"/g, '')
        // style="[^"]*display: none[^"]*"
        return data.replace( new RegExp( '<' + tag + '[^>]*style="[^"]*display: none[^"]*"[^>]*>[^<]*</' + tag + '[^>]*>', 'gi' ), '' ).replace( new RegExp( '<' + tag + '[^>]*style="[^"]*display: none[^"][^>]*>', 'gi' ), '' );
    }
    data = removeTags( 'meta', data );
    data = removeTags( 'link', data );
    data = removeTags( 'script', data );
    data = removeTags( 'style', data );
    data = removeTags( 'svg', data );
    data = removeTags( 'img', data );
    data = removeTags( 'path', data );
    data = removeHiddenTags( 'code', data );
    data = data.replace(/<!--[\s\S]*?-->/g, '');
    
    // Then remove any malformed closing meta tags
    return data;

  }

  async getDom(sessionId: string , fullDom: boolean = false ): Promise<{ dom : string}> {
    await this.ensureBrowserConnection();
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    await this.updateLastUrl(session);
    const dom =await session.page.content();
    return { dom : fullDom ? String(dom) : this.minifyDom(String(dom)) };
  }

  async searchDom(sessionId: string, query: DOMSearchQuery): Promise<any[]> {
    await this.ensureBrowserConnection();
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    await this.updateLastUrl(session);

    const { method, selector, exact = false, timeout = 5000, all = true, innerText = true, innerHTML = false, attributes = [] } = query;
    
    try {
      let elements;
      switch (method) {
        case 'css':
          elements = all ? await session.page.$$(selector) : [await session.page.$(selector)];
          break;
        case 'xpath':
          elements = all ? await session.page.$$(`:xpath(${selector})`) : [await session.page.$(`xpath=${selector}`)];
          break;
        case 'text':
          elements = all 
            ? await session.page.$$(`text=${exact ? '"' + selector + '"' : selector}`) 
            : [await session.page.$(`text=${exact ? '"' + selector + '"' : selector}`)];
          break;
        case 'role':
          elements = all 
            ? await session.page.$$(`[role="${selector}"]`) 
            : [await session.page.$(`[role="${selector}"]`)];
          break;
        case 'testid':
          elements = all 
            ? await session.page.$$(`[data-testid="${selector}"]`) 
            : [await session.page.$(`[data-testid="${selector}"]`)];
          break;
        default:
          throw new BadRequestException(`Unsupported search method: ${method}`);
      }

      elements = elements.filter(el => el !== null);
      
      const results = await Promise.all(elements.map(async (element) => {
        if (!element) return null;
        
        const result: any = {};
        
        // Check element visibility
        try {
          const isVisible = await element.isVisible();
          const isEnabled = await element.isEnabled();
          const box = await element.boundingBox();
          
          result.visibility = {
            isVisible,
            isEnabled,
            // Check if element has size and position
            hasSize: box !== null && box.width > 0 && box.height > 0,
            // If we have a box, include the coordinates
            ...(box && {
              x: box.x,
              y: box.y,
              width: box.width,
              height: box.height
            })
          };
        } catch (error) {
          console.error('Failed to check element visibility:', error);
          result.visibility = {
            isVisible: false,
            isEnabled: false,
            hasSize: false
          };
        }
        
        if (innerText) {
          result.innerText = await element.innerText();
        }
        
        if (innerHTML) {
          result.innerHTML = await element.innerHTML();
        }
        
        if (attributes.length > 0) {
          result.attributes = {};
          for (const attr of attributes) {
            result.attributes[attr] = await element.getAttribute(attr);
          }
        }

        // Generate a unique selector for this element
        try {
          // First try to get a simple selector using common attributes
          const id = await element.getAttribute('id');
          if (id) {
            result.uniqueSelector = `#${id}`;
            return result;
          }

          const name = await element.getAttribute('name');
          if (name) {
            const tagName = await element.evaluate(el => el.tagName.toLowerCase());
            result.uniqueSelector = `${tagName}[name="${name}"]`;
            return result;
          }

          const testId = await element.getAttribute('data-testid');
          if (testId) {
            result.uniqueSelector = `[data-testid="${testId}"]`;
            return result;
          }

          const role = await element.getAttribute('role');
          if (role) {
            result.uniqueSelector = `[role="${role}"]`;
            return result;
          }

          // If no simple selector works, generate a more specific one
          const specificSelector = await element.evaluate((el) => {
            const getPath = (element: Element): string => {
              if (!element.parentElement) return '';
              
              const index = Array.from(element.parentElement.children)
                .filter(child => child.tagName === element.tagName)
                .indexOf(element) + 1;
              
              const tag = element.tagName.toLowerCase();
              const classes = Array.from(element.classList).join('.');
              const classSelector = classes ? `.${classes}` : '';
              const nthChild = index > 1 ? `:nth-of-type(${index})` : '';
              
              return `${getPath(element.parentElement)} > ${tag}${classSelector}${nthChild}`;
            };
            
            return getPath(el).trim();
          });

          result.uniqueSelector = specificSelector;
        } catch (error) {
          console.error('Failed to generate unique selector:', error);
          result.uniqueSelector = null;
        }
        
        return result;
      }));

      return results.filter(r => r !== null);
    } catch (error) {
      throw new BadRequestException(`Failed to search DOM: ${error.message}`);
    }
  }

  async typeText(sessionId: string, selector: string, text: string): Promise<void> {
    this.logger.log(`Typing text into element with selector: "${selector}" with text: "${text}"`);
    await this.ensureBrowserConnection();
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    try {
      await this.getSessionLock(sessionId);
      if( selector ) {
        await session.page.waitForSelector(selector, { state: 'visible', timeout: 2000 });
        await session.page.fill(selector, text);
      } else {
        await session.page.keyboard.type(text);
      }
      await this.updateLastUrl(session);
      await this.releaseSessionLock(sessionId);
    } catch (error) {
      await this.releaseSessionLock(sessionId);
      throw new BadRequestException(`Failed to type text: ${error.message}`);
    }
  }

  async clickElement(sessionId: string, selector?: string, x?: number, y?: number): Promise<void> {
    this.logger.log(`Clicking element with selector: ${selector} at coordinates: (${x}, ${y})`);
    await this.ensureBrowserConnection();
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }

    try {
      if (selector) {
        // Selector-based clicking
        await session.page.waitForSelector(selector, { state: 'visible', timeout: 2000 });
        await session.page.click(selector);
      } else if (typeof x === 'number' && typeof y === 'number') {
        // Coordinate-based clicking
        await session.page.mouse.click(x, y);
      } else {
        throw new BadRequestException('Either selector or coordinates (x,y) must be provided');
      }

      // Wait a bit for any navigation that might happen after click
      // await session.page.waitForLoadState('networkidle').catch(() => {});
      await this.updateLastUrl(session);
    } catch (error) {
      throw new BadRequestException(`Failed to click element: ${error.message}`);
    }
  }

  async keepAlive(sessionId: string): Promise<void> {
    await this.ensureBrowserConnection();
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    try {
      // Evaluate a simple expression to keep the session alive
      await session.page.evaluate(() => true);
      await this.updateLastUrl(session);
    } catch (error) {
      throw new BadRequestException(`Failed to keep session alive: ${error.message}`);
    }
  }

  async closeSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    try {
      await session.page.close().catch(() => {});
      await session.context.close().catch(() => {});
      this.sessions.delete(sessionId);
      console.log(`Session ${sessionId} closed successfully`);
    } catch (error) {
      console.error(`Error closing session ${sessionId}:`, error);
      throw new BadRequestException(`Failed to close session: ${error.message}`);
    }
  }

  async pressKey(sessionId: string, key: string): Promise<void> {
    this.logger.log(`Pressing key: ${key}`);
    await this.ensureBrowserConnection();
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    try {
      await session.page.keyboard.press(key);
      await this.updateLastUrl(session);
    } catch (error) {
      throw new BadRequestException(`Failed to press key: ${error.message}`);
    }
  }
}

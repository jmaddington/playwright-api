import { ApiProperty } from '@nestjs/swagger';
import { DOMSearchMethod } from './app.types';

export class CreateSessionDto {
  @ApiProperty({
    description: 'Name of the browser session',
    example: 'My Test Session'
  })
  name: string;
}

export class SessionResponseDto {
  @ApiProperty({
    description: 'Unique identifier of the session',
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  id: string;

  @ApiProperty({
    description: 'Name of the session',
    example: 'My Test Session'
  })
  name: string;
}

export class GotoUrlDto {
  @ApiProperty({
    description: 'URL to navigate to',
    example: 'https://www.google.com'
  })
  url: string;
}

export class DOMSearchDto {
  @ApiProperty({
    description: 'Search method to use',
    enum: ['css', 'xpath', 'text', 'role', 'testid'],
    example: 'css'
  })
  method: DOMSearchMethod;

  @ApiProperty({
    description: 'Selector string to search for',
    example: 'input[name="q"]'
  })
  selector: string;

  @ApiProperty({
    description: 'Whether to perform exact text matching',
    required: false,
    default: false
  })
  exact?: boolean;

  @ApiProperty({
    description: 'Timeout in milliseconds',
    required: false,
    default: 5000
  })
  timeout?: number;

  @ApiProperty({
    description: 'Whether to return all matches or just the first one',
    required: false,
    default: true
  })
  all?: boolean;

  @ApiProperty({
    description: 'Whether to return innerText of matches',
    required: false,
    default: true
  })
  innerText?: boolean;

  @ApiProperty({
    description: 'Whether to return innerHTML of matches',
    required: false,
    default: false
  })
  innerHTML?: boolean;

  @ApiProperty({
    description: 'List of attributes to return for each match',
    required: false,
    type: [String],
    example: ['id', 'class', 'href']
  })
  attributes?: string[];
}

export class TypeTextDto {
  @ApiProperty({
    description: 'Selector to find the element',
    example: 'input[name="q"]'
  })
  selector: string;

  @ApiProperty({
    description: 'Text to type into the element',
    example: 'search query'
  })
  text: string;
}

export class ClickElementDto {
  @ApiProperty({
    description: 'Selector to find the element',
    example: 'button[name="btnK"]',
    required: false
  })
  selector?: string;

  @ApiProperty({
    description: 'X coordinate to click',
    example: 100,
    required: false
  })
  x?: number;

  @ApiProperty({
    description: 'Y coordinate to click',
    example: 200,
    required: false
  })
  y?: number;
  // At least one of selector or coordinates must be provided
}

export class KeyPressDto {
  @ApiProperty({
    description: 'Key to press (e.g., "Enter", "Tab", "ArrowDown")',
    example: 'Enter'
  })
  keypress: string;
}

export class SuccessResponseDto {
  @ApiProperty({
    description: 'Whether the operation was successful',
    example: true
  })
  success: boolean;
}
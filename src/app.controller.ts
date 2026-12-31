import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { AppService } from './app.service.js';

export interface NoteDto {
  title: string;
  content: string;
}

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('notes')
  getNotes() {
    return this.appService.getNotes();
  }

  @Get('notes/:id')
  getNote(@Param('id', ParseIntPipe) id: number) {
    return this.appService.getNote(id);
  }

  @Post('notes')
  createNote(@Body() body: NoteDto) {
    this.validateNote(body);
    return this.appService.createNote(body.title, body.content);
  }

  @Put('notes/:id')
  updateNote(@Param('id', ParseIntPipe) id: number, @Body() body: NoteDto) {
    this.validateNote(body);
    return this.appService.updateNote(id, body.title, body.content);
  }

  @Delete('notes/:id')
  deleteNote(@Param('id', ParseIntPipe) id: number): void {
    this.appService.deleteNote(id);
  }

  private validateNote(body: NoteDto): void {
    if (
      !body ||
      typeof body.title !== 'string' ||
      typeof body.content !== 'string' ||
      body.title.trim().length === 0
    ) {
      throw new BadRequestException('A non-empty title and content are required');
    }
  }
}

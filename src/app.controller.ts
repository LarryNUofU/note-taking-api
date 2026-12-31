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

export interface CreateUserDto {
  username: string;
}

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Post('users')
  createUser(@Body() body: CreateUserDto) {
    if (!body || typeof body.username !== 'string') {
      throw new BadRequestException('A non-empty username is required');
    }
    this.validateUsernameFormat(body.username);
    return this.appService.createUser(body.username);
  }

  @Delete('users/:username')
  deleteUser(@Param('username') username: string): void {
    this.validateUsernameFormat(username);
    this.appService.deleteUser(username);
  }

  @Get('users/:username/notes')
  getNotes(@Param('username') username: string) {
    this.validateUsernameFormat(username);
    return this.appService.getNotes(username);
  }

  @Get('users/:username/notes/:id')
  getNote(@Param('username') username: string, @Param('id', ParseIntPipe) id: number) {
    this.validateUsernameFormat(username);
    return this.appService.getNote(username, id);
  }

  @Post('users/:username/notes')
  createNote(@Param('username') username: string, @Body() body: NoteDto) {
    this.validateUsernameFormat(username);
    this.validateNote(body);
    return this.appService.createNote(username, body.title, body.content);
  }

  @Put('users/:username/notes/:id')
  updateNote(
    @Param('username') username: string,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: NoteDto,
  ) {
    this.validateUsernameFormat(username);
    this.validateNote(body);
    return this.appService.updateNote(username, id, body.title, body.content);
  }


  
  @Delete('users/:username/notes/:id')
  deleteNote(@Param('username') username: string, @Param('id', ParseIntPipe) id: number): void {
    this.validateUsernameFormat(username);
    this.appService.deleteNote(username, id);
  }


  private validateUsernameFormat(username: string): void {
    if (!username || username.trim().length === 0) {
      throw new BadRequestException('A non-empty username is required');
    }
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

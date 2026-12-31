import { Injectable, NotFoundException, OnModuleDestroy } from '@nestjs/common';
import { DatabaseSync } from 'node:sqlite';

@Injectable()
export class AppService implements OnModuleDestroy {
  private readonly database: DatabaseSync;

  constructor() {
    this.database = new DatabaseSync(process.env.DATABASE_PATH ?? 'notes.db');
    this.initializeDatabase();
  }

  getHello(): string {
    return 'Hello World!!!!!!!';
  }

  getNotes() {
    return this.database
      .prepare('SELECT * FROM notes ORDER BY updatedAt DESC')
      .all();
  }

  getNote(id: number) {
    const note = this.database.prepare('SELECT * FROM notes WHERE id = ?').get(id);
    if (!note) {
      throw new NotFoundException(`Note ${id} not found`);
    }
    return note;
  }

  createNote(title: string, content: string) {
    const result = this.database
      .prepare('INSERT INTO notes (title, content) VALUES (?, ?)')
      .run(title, content);
    return this.getNote(Number(result.lastInsertRowid));
  }

  updateNote(id: number, title: string, content: string) {
    const result = this.database
      .prepare(
        `UPDATE notes
         SET title = ?, content = ?, updatedAt = CURRENT_TIMESTAMP
         WHERE id = ?`,
      )
      .run(title, content, id);

    if (result.changes === 0) {
      throw new NotFoundException(`Note ${id} not found`);
    }
    return this.getNote(id);
  }

  deleteNote(id: number): void {
    const result = this.database.prepare('DELETE FROM notes WHERE id = ?').run(id);
    if (result.changes === 0) {
      throw new NotFoundException(`Note ${id} not found`);
    }
  }

  onModuleDestroy(): void {
    this.database.close();
  }

  private initializeDatabase(): void {
    this.database.exec('PRAGMA journal_mode = WAL');
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) STRICT
    `);
  }
}

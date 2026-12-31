import {
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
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

  createUser(username: string) {
    const result = this.database
      .prepare('INSERT INTO users (username) VALUES (?) ON CONFLICT(username) DO NOTHING')
      .run(username);
    if (result.changes === 0) {
      throw new ConflictException(`User ${username} already exists`);
    }
    return this.database.prepare('SELECT * FROM users WHERE username = ?').get(username);
  }

  deleteUser(username: string): void {
    this.database.exec('BEGIN');
    try {
      this.database.prepare('DELETE FROM notes WHERE username = ?').run(username);
      const result = this.database.prepare('DELETE FROM users WHERE username = ?').run(username);
      if (result.changes === 0) {
        throw new NotFoundException(`User ${username} not found`);
      }
      this.database.exec('COMMIT');
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }

  getNotes(username: string) {
    this.assertUserExists(username);
    return this.database
      .prepare('SELECT * FROM notes WHERE username = ? ORDER BY updatedAt DESC')
      .all(username);
  }

  getNote(username: string, id: number) {
    this.assertUserExists(username);
    const note = this.database
      .prepare('SELECT * FROM notes WHERE id = ? AND username = ?')
      .get(id, username);
    if (!note) {
      throw new NotFoundException(`Note ${id} not found`);
    }
    return note;
  }

  createNote(username: string, title: string, content: string) {
    this.assertUserExists(username);
    const result = this.database
      .prepare('INSERT INTO notes (username, title, content) VALUES (?, ?, ?)')
      .run(username, title, content);
    return this.getNote(username, Number(result.lastInsertRowid));
  }

  updateNote(username: string, id: number, title: string, content: string) {
    this.assertUserExists(username);
    const result = this.database
      .prepare(
        `UPDATE notes
         SET title = ?, content = ?, updatedAt = CURRENT_TIMESTAMP
         WHERE id = ? AND username = ?`,
      )
      .run(title, content, id, username);

    if (result.changes === 0) {
      throw new NotFoundException(`Note ${id} not found`);
    }
    return this.getNote(username, id);
  }

  deleteNote(username: string, id: number): void {
    this.assertUserExists(username);
    const result = this.database
      .prepare('DELETE FROM notes WHERE id = ? AND username = ?')
      .run(id, username);
    if (result.changes === 0) {
      throw new NotFoundException(`Note ${id} not found`);
    }
  }

  onModuleDestroy(): void {
    this.database.close();
  }

  private initializeDatabase(): void {
    this.database.exec('PRAGMA journal_mode = WAL');
    this.database.exec('PRAGMA foreign_keys = ON');
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY,
        username TEXT NOT NULL UNIQUE
      ) STRICT
    `);
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY,
        username TEXT NOT NULL REFERENCES users(username),
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) STRICT
    `);

  }

  private assertUserExists(username: string): void {
    const user = this.database
      .prepare('SELECT 1 FROM users WHERE username = ?')
      .get(username);
    if (!user) {
      throw new NotFoundException(`User ${username} not found`);
    }
  }
}

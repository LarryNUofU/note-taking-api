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

  // Returns a simple message indicating that the API is running
  getHello(): string {
    return 'Note taking API is running!';
  }

  // Creates a new user with the given username.
  // Throws a ConflictException if the user already exists.
  createUser(username: string) {
    const result = this.database
      .prepare('INSERT INTO users (username) VALUES (?) ON CONFLICT(username) DO NOTHING')
      .run(username);
    if (result.changes === 0) {
      throw new ConflictException(`User ${username} already exists`);
    }
    return this.database.prepare('SELECT * FROM users WHERE username = ?').get(username);
  }

  // Deletes a user with the given username.
  // Throws a NotFoundException if the user does not exist.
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

  // Retrieves all notes for a specific user.
  // Throws a NotFoundException if the user does not exist.
  getNotes(username: string) {
    this.assertUserExists(username);
    return this.database
      .prepare('SELECT * FROM notes WHERE username = ? ORDER BY updatedAt DESC')
      .all(username);
  }

  // Retrieves a specific note for a user by its ID.
  // Throws a NotFoundException if the user or note does not exist.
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

  // Creates a new note for a specific user.
  // Throws a NotFoundException if the user does not exist.
  createNote(username: string, title: string, content: string) {
    this.assertUserExists(username);
    const result = this.database
      .prepare('INSERT INTO notes (username, title, content) VALUES (?, ?, ?)')
      .run(username, title, content);
    return this.getNote(username, Number(result.lastInsertRowid));
  }

  // Updates a specific note for a user by its ID.
  // Throws a NotFoundException if the user or note does not exist.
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

  // Deletes a specific note for a user by its ID.
  // Throws a NotFoundException if the user or note does not exist.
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
    // Initializes the SQLite database with the necessary tables and settings. WAL mode improves performance.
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

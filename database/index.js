import { Database } from '@nozbe/watermelondb';
import { ExpoSQLiteAdapter } from '@nozbe/watermelondb/adapters/expo-sqlite';
import { schema } from './schema';
import { Post } from './models/Post';
import { Comment } from './models/Comment';

const adapter = new ExpoSQLiteAdapter({ schema });

export const database = new Database({
  adapter,
  modelClasses: [Post, Comment],
});

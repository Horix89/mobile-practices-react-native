import { Model } from '@nozbe/watermelondb';

export class Post extends Model {
  static table = 'posts';
  // Los campos se leen desde el schema
  // No necesitás declararlos en la clase
  // Accedés con: post.title, post.body, post.user_id
}

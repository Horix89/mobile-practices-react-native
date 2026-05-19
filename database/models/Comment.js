import { Model } from '@nozbe/watermelondb';

export class Comment extends Model {
  static table = 'comments';
  // Los campos se leen desde el schema
  // No necesitás declararlos en la clase
  // Accedés con: comment.body, comment.post_id
}

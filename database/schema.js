import { tableSchema, appSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'posts',
      columns: [
        { name: 'title',   type: 'string' },
        { name: 'body',    type: 'string' },
        { name: 'user_id', type: 'string' },
      ],
    }),
    tableSchema({
      name: 'comments',
      columns: [
        { name: 'body',    type: 'string' },
        { name: 'post_id', type: 'string', isIndexed: true },
      ],
    }),
  ],
});

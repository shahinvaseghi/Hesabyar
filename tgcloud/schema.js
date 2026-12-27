import {table,integer,text,index} from 'sdk/db';
export const ledger=table('ledger',{id:integer('id').primaryKey(),version:integer('version').notNull().default(0),data:text('data').notNull()});
export const files=table('receipt_files',{id:text('id').primaryKey(),ownerId:text('owner_id').notNull(),transactionId:text('transaction_id').notNull(),name:text('name').notNull(),mime:text('mime').notNull(),size:integer('size').notNull(),chunks:integer('chunks').notNull(),ready:integer('ready').notNull().default(0),createdAt:text('created_at').notNull()});
export const chunks=table('receipt_chunks',{id:text('id').primaryKey(),fileId:text('file_id').notNull(),part:integer('part').notNull(),data:text('data').notNull()},t=>({fileIdx:index('receipt_file_idx').on(t.fileId)}));
export const backups=table('ledger_backups',{id:text('id').primaryKey(),createdAt:text('created_at').notNull(),data:text('data').notNull()});
export const dangAccess=table('dang_access',{id:text('id').primaryKey(),name:text('name').notNull(),enabled:integer('enabled').notNull()});
export const dangBooks=table('dang_books',{id:text('id').primaryKey(),version:integer('version').notNull(),data:text('data').notNull()});

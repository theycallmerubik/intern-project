import express, { Request, Response } from 'express';
import cors from 'cors';
import sql from 'mssql';
import { poolPromise } from './db';
import { UserRow, RoleRow, PermissionRow } from './types';

const app = express();
app.use(cors());
app.use(express.json());

async function fetchUserRolesAndScopes(pool: sql.ConnectionPool, userId: number) {
  const rolesResult = await pool
    .request()
    .input('userId', sql.Int, userId)
    .query<RoleRow>(`
      SELECT r.id, r.name, r.description
      FROM Roles r
      JOIN User_Roles ur ON r.id = ur.role_id
      WHERE ur.user_id = @userId
    `);

  const permsResult = await pool
    .request()
    .input('userId', sql.Int, userId)
    .query<PermissionRow>(`
      SELECT DISTINCT p.code, p.description
      FROM Permissions p
      JOIN Role_Permissions rp ON p.id = rp.permission_id
      JOIN User_Roles ur ON rp.role_id = ur.role_id
      WHERE ur.user_id = @userId
    `);

  return {
    roles: rolesResult.recordset,
    scopes: permsResult.recordset.map((p) => p.code),
  };
}

app.post('/api/auth/login', async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body as { username?: string; password?: string };

  if (!username || !password) {
    res.status(400).json({ message: 'username and password are required' });
    return;
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input('username', sql.NVarChar(50), username)
      .query<UserRow>('SELECT id, username, password_hash, full_name, is_active FROM Users WHERE username = @username');

    const user = result.recordset[0];
    if (!user || user.password_hash !== password) {
      res.status(401).json({ message: 'invalid credentials' });
      return;
    }

    if (!user.is_active) {
      res.status(403).json({ message: 'account is inactive' });
      return;
    }

    const access = await fetchUserRolesAndScopes(pool, user.id);

    res.json({
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
      },
      ...access,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

app.get('/api/users/:id/access', async (req: Request, res: Response): Promise<void> => {
  const userId = Number(req.params.id);
  if (Number.isNaN(userId)) {
    res.status(400).json({ valid: false, message: 'invalid id' });
    return;
  }

  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input('userId', sql.Int, userId)
      .query<UserRow>('SELECT id, username, full_name, is_active FROM Users WHERE id = @userId');

    const user = result.recordset[0];
    if (!user) {
      res.status(404).json({ valid: false, message: 'user not found' });
      return;
    }

    if (!user.is_active) {
      res.status(403).json({
        valid: false,
        message: 'user is inactive',
        user: { id: user.id, username: user.username, full_name: user.full_name },
      });
      return;
    }

    const access = await fetchUserRolesAndScopes(pool, user.id);

    res.json({
      valid: true,
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
      },
      ...access,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ valid: false, message: 'server error' });
  }
});

app.get('/api/users', async (_req: Request, res: Response): Promise<void> => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .query('SELECT id, username, full_name, is_active, created_at FROM Users');

    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

app.post('/api/users', async (req: Request, res: Response): Promise<void> => {
  const { username, password, full_name, role_id } = req.body as {
    username?: string;
    password?: string;
    full_name?: string;
    role_id?: number;
  };

  if (!username || !password || !full_name) {
    res.status(400).json({ message: 'username, password and full_name are required' });
    return;
  }

  try {
    const pool = await poolPromise;
    const insertRes = await pool
      .request()
      .input('username', sql.NVarChar(50), username)
      .input('password', sql.NVarChar(255), password)
      .input('fullName', sql.NVarChar(100), full_name)
      .query<{ id: number }>(`
        INSERT INTO Users (username, password_hash, full_name)
        OUTPUT INSERTED.id
        VALUES (@username, @password, @fullName)
      `);

    const userId = insertRes.recordset[0].id;

    if (role_id) {
      await pool
        .request()
        .input('userId', sql.Int, userId)
        .input('roleId', sql.Int, role_id)
        .query('INSERT INTO User_Roles (user_id, role_id) VALUES (@userId, @roleId)');
    }

    res.status(201).json({ id: userId, username, full_name });
  } catch (err: any) {
    if (err?.number === 2627 || err?.number === 2601) {
      res.status(409).json({ message: 'username already exists' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

app.get('/api/roles', async (_req: Request, res: Response): Promise<void> => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query<RoleRow>('SELECT id, name, description FROM Roles');
    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

app.post('/api/users/:id/roles', async (req: Request, res: Response): Promise<void> => {
  const userId = Number(req.params.id);
  const { role_id } = req.body as { role_id?: number };

  if (Number.isNaN(userId) || !role_id) {
    res.status(400).json({ message: 'valid user id and role_id are required' });
    return;
  }

  try {
    const pool = await poolPromise;
    await pool
      .request()
      .input('userId', sql.Int, userId)
      .input('roleId', sql.Int, role_id)
      .query('INSERT INTO User_Roles (user_id, role_id) VALUES (@userId, @roleId)');

    res.status(201).json({ message: 'role assigned' });
  } catch (err: any) {
    if (err?.number === 2627) {
      res.status(409).json({ message: 'user already has this role' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'server error' });
  }
});

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
<?php

namespace App\Controllers\Api;

use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class UserController extends BaseApiController
{
    public function index(): ResponseInterface
    {
        $userModel = new UserModel();
        $users     = $userModel->listAllSafe();

        return $this->success(['users' => $users], 'Users fetched.');
    }

    public function create(): ResponseInterface
    {
        $data = $this->getJsonBody();
        $normalized = [
            'name'      => trim((string) ($data['name'] ?? '')),
            'email'     => strtolower(trim((string) ($data['email'] ?? ''))),
            'password'  => (string) ($data['password'] ?? ''),
            'role'      => trim((string) ($data['role'] ?? 'user')),
            'is_active' => isset($data['is_active']) ? (int) (bool) $data['is_active'] : 1,
        ];

        $errors = $this->validatePayload($normalized, [
            'name'     => 'required|min_length[2]|max_length[100]',
            'email'    => 'required|valid_email|max_length[150]',
            'password' => 'required|min_length[6]|max_length[100]',
            'role'     => 'required|in_list[admin,user]',
        ]);

        if ($errors !== null) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $userModel = new UserModel();
        if ($userModel->findByEmail($normalized['email']) !== null) {
            return $this->error('Validation failed.', 422, [
                'email' => 'A user with this email already exists.',
            ]);
        }

        $insertId = $userModel->insert([
            'name'      => $normalized['name'],
            'email'     => $normalized['email'],
            'password'  => password_hash($normalized['password'], PASSWORD_BCRYPT),
            'role'      => $normalized['role'],
            'is_active' => $normalized['is_active'],
        ]);

        if (! $insertId) {
            return $this->error('Failed to create user.', 500);
        }

        $user = $userModel->select('id, name, email, role, is_active, created_at, updated_at')->find((int) $insertId);

        return $this->success(['user' => $user], 'User created successfully.', 201);
    }

    public function update(int $id): ResponseInterface
    {
        $userModel = new UserModel();
        $existing  = $userModel->find($id);

        if (! $existing) {
            return $this->error('User not found.', 404);
        }

        $data = $this->getJsonBody();
        $normalized = [
            'name'     => trim((string) ($data['name'] ?? '')),
            'email'    => strtolower(trim((string) ($data['email'] ?? ''))),
            'password' => (string) ($data['password'] ?? ''),
            'role'     => trim((string) ($data['role'] ?? $existing['role'])),
        ];

        $errors = $this->validatePayload($normalized, [
            'name'     => 'required|min_length[2]|max_length[100]',
            'email'    => 'required|valid_email|max_length[150]',
            'password' => 'permit_empty|min_length[6]|max_length[100]',
            'role'     => 'required|in_list[admin,user]',
        ]);

        if ($errors !== null) {
            return $this->error('Validation failed.', 422, $errors);
        }

        $duplicate = $userModel->where('email', $normalized['email'])->where('id !=', $id)->first();
        if ($duplicate !== null) {
            return $this->error('Validation failed.', 422, [
                'email' => 'Another user already uses this email address.',
            ]);
        }

        if ($id === $this->currentUserId() && $normalized['role'] !== 'admin') {
            return $this->error('You cannot remove your own admin role.', 422, [
                'role' => 'Cannot demote your own currently signed-in account.',
            ]);
        }

        $updatePayload = [
            'name'  => $normalized['name'],
            'email' => $normalized['email'],
            'role'  => $normalized['role'],
        ];

        if ($normalized['password'] !== '') {
            $updatePayload['password'] = password_hash($normalized['password'], PASSWORD_BCRYPT);
        }

        if (array_key_exists('is_active', $data)) {
            $newActive = (int) (bool) $data['is_active'];
            if ($id === $this->currentUserId() && $newActive === 0) {
                return $this->error('You cannot deactivate your own account.', 422);
            }
            $updatePayload['is_active'] = $newActive;
        }

        $userModel->update($id, $updatePayload);
        $user = $userModel->select('id, name, email, role, is_active, created_at, updated_at')->find($id);

        return $this->success(['user' => $user], 'User updated successfully.');
    }

    public function toggleStatus(int $id): ResponseInterface
    {
        $userModel = new UserModel();
        $existing  = $userModel->find($id);

        if (! $existing) {
            return $this->error('User not found.', 404);
        }

        if ($id === $this->currentUserId()) {
            return $this->error('You cannot deactivate your own currently signed-in account.', 422);
        }

        $data      = $this->getJsonBody();
        $newStatus = array_key_exists('is_active', $data)
            ? (int) (bool) $data['is_active']
            : ((int) $existing['is_active'] === 1 ? 0 : 1);

        $userModel->update($id, ['is_active' => $newStatus]);
        $user = $userModel->select('id, name, email, role, is_active, created_at, updated_at')->find($id);

        return $this->success(['user' => $user], $newStatus === 1 ? 'User activated.' : 'User deactivated.');
    }
}

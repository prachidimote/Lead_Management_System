<?php

namespace App\Filters;

use App\Libraries\AuthContext;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class RoleFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $user = AuthContext::user();
        if (! $user) {
            return service('response')->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Authentication required.',
            ]);
        }

        $allowedRoles = is_array($arguments) ? $arguments : [];
        if ($allowedRoles !== [] && ! in_array($user['role'], $allowedRoles, true)) {
            return service('response')->setStatusCode(403)->setJSON([
                'status'  => 'error',
                'message' => 'Access denied. You do not have permission for this resource.',
            ]);
        }

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return null;
    }
}

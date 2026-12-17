<?php

use CodeIgniter\Router\RouteCollection;

/**
 * @var RouteCollection $routes
 */
$routes->options('(:any)', static function () {
    return service('response')->setStatusCode(204);
});

$routes->get('/', static function () {
    return service('response')->setJSON([
        'status'  => 'success',
        'message' => 'Lead Management System API is running.',
    ]);
});

$routes->group('api', ['namespace' => 'App\Controllers\Api'], static function (RouteCollection $routes): void {
    // Public Auth
    $routes->post('auth/login', 'AuthController::login');

    // Authenticated Routes (Admin & User)
    $routes->group('', ['filter' => 'auth'], static function (RouteCollection $routes): void {
        $routes->get('auth/me', 'AuthController::me');
        $routes->post('auth/logout', 'AuthController::logout');

        $routes->get('dashboard', 'DashboardController::index');
        $routes->get('statuses', 'StatusController::index');

        $routes->get('leads', 'LeadController::index');
        $routes->post('leads', 'LeadController::create');
        $routes->get('leads/(:num)', 'LeadController::show/$1');
        $routes->put('leads/(:num)', 'LeadController::update/$1');
        $routes->delete('leads/(:num)', 'LeadController::delete/$1');

        $routes->get('leads/(:num)/updates', 'LeadUpdateController::index/$1');
        $routes->post('leads/(:num)/updates', 'LeadUpdateController::create/$1');
    });

    // Admin-Only Routes
    $routes->group('', ['filter' => ['auth', 'role:admin']], static function (RouteCollection $routes): void {
        $routes->post('leads/import', 'LeadController::import');
        $routes->get('leads/export', 'LeadController::export');

        $routes->get('users', 'UserController::index');
        $routes->post('users', 'UserController::create');
        $routes->put('users/(:num)', 'UserController::update/$1');
        $routes->patch('users/(:num)/status', 'UserController::toggleStatus/$1');

        $routes->post('statuses', 'StatusController::create');
        $routes->put('statuses/(:num)', 'StatusController::update/$1');
        $routes->patch('statuses/(:num)/status', 'StatusController::toggleStatus/$1');
    });
});

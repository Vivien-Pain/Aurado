<?php

namespace App\Controller\Admin;

use App\Entity\User;
use EasyCorp\Bundle\EasyAdminBundle\Attribute\AdminDashboard;
use EasyCorp\Bundle\EasyAdminBundle\Config\Dashboard;
use EasyCorp\Bundle\EasyAdminBundle\Config\MenuItem;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractDashboardController;
use EasyCorp\Bundle\EasyAdminBundle\Router\AdminUrlGenerator;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Http\Attribute\IsGranted; // <-- L'IMPORT IMPORTANT

#[IsGranted('ROLE_ADMIN')] // <-- ON RE-VERROUILLE ICI
#[AdminDashboard(routePath: '/admin', routeName: 'admin')]
class DashboardController extends AbstractDashboardController
{
    public function index(): Response
    {
        $adminUrlGenerator = $this->container->get(AdminUrlGenerator::class);

        // FIX DU 504
        if ($this->container->get('request_stack')->getCurrentRequest()->query->get('crudAction')) {
            return parent::index();
        }

        return $this->redirect($adminUrlGenerator->setController(UserCrudController::class)->generateUrl());
    }

    public function configureDashboard(): Dashboard
    {
        return Dashboard::new()->setTitle('Réseau Social - Administration');
    }

    public function configureMenuItems(): iterable
    {
        yield MenuItem::linkToDashboard('Accueil', 'fa fa-home');
        yield MenuItem::linkToRoute('Utilisateurs', 'fas fa-users', 'admin', [
            'crudAction' => 'index',
            'crudControllerFqcn' => UserCrudController::class,
        ]);

        // BONUS : On ajoute un bouton pour se déconnecter de l'admin !
        yield MenuItem::section('Action');
        yield MenuItem::linkToRoute('Déconnexion', 'fas fa-sign-out-alt', 'admin_logout');
    }
}

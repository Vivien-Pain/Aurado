<?php

namespace App\Controller\Admin;

use App\Entity\User;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractCrudController;
use EasyCorp\Bundle\EasyAdminBundle\Field\BooleanField;
use EasyCorp\Bundle\EasyAdminBundle\Field\DateTimeField;
use EasyCorp\Bundle\EasyAdminBundle\Field\IdField;
use EasyCorp\Bundle\EasyAdminBundle\Field\TextareaField;
use EasyCorp\Bundle\EasyAdminBundle\Field\AssociationField;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Config\Action;
use EasyCorp\Bundle\EasyAdminBundle\Config\Actions;

class PostCrudController extends AbstractCrudController
{
    public static function getEntityFqcn(): string
    {
        return User::class;
    }

    public function configureCrud(Crud $crud): Crud
    {
        return $crud
            ->setEntityLabelInSingular('Message')
            ->setEntityLabelInPlural('Messages')
            // CRITÈRE : visualiser et/ou rechercher des contenus
            ->setSearchFields(['content', 'author.email', 'author.displayName'])
            ->setDefaultSort(['createdAt' => 'DESC']);
    }

    public function configureActions(Actions $actions): Actions
    {
        return $actions
            // On désactive la création depuis l'admin (les posts viennent des utilisateurs)
            ->disable(Action::NEW)

            // Ajout du bouton de détail pour la visualisation
            ->add(Crud::PAGE_INDEX, Action::DETAIL)

            // CRITÈRE : Un bouton permet de supprimer un contenu
            // On s'assure que l'action DELETE est bien visible et explicite
            ->update(Crud::PAGE_INDEX, Action::DELETE, function (Action $action) {
                return $action->setIcon('fa fa-trash')->setLabel('Supprimer');
            })
            ->update(Crud::PAGE_DETAIL, Action::DELETE, function (Action $action) {
                return $action->setIcon('fa fa-trash')->setLabel('Supprimer');
            });
    }

    public function configureFields(string $pageName): iterable
    {
        return [
            IdField::new('id')->hideOnForm(),

            TextareaField::new('content', 'Contenu')
                ->setFormTypeOption('disabled', true),

            AssociationField::new('author', 'Auteur')->hideOnForm(),

            DateTimeField::new('createdAt', 'Date de création')
                ->setTimezone('Europe/Paris')
                ->setFormat('dd/MM/yyyy HH:mm')
                ->hideOnForm(),

            BooleanField::new('isCensored', 'Censuré (Masque le contenu)')
                ->renderAsSwitch(true),
        ];
    }
}

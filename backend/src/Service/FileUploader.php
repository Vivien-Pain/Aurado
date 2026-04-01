<?php

declare(strict_types=1);

namespace App\Service;

use Symfony\Component\DependencyInjection\ParameterBag\ParameterBagInterface;
use Symfony\Component\HttpFoundation\File\Exception\FileException;
use Symfony\Component\HttpFoundation\File\UploadedFile;

class FileUploader
{
    public function __construct(private readonly ParameterBagInterface $parameterBag) {}

    public function uploadFile(UploadedFile $file, string $targetDirectory): string
    {
        $extension = $file->guessExtension() ?? $file->getClientOriginalExtension() ?? 'bin';
        $filename = uniqid('', true) . '.' . $extension;
        $uploadPath = $this->parameterBag->get('kernel.project_dir') . '/public/uploads/' . $targetDirectory;

        if (!is_dir($uploadPath) && !mkdir($uploadPath, 0755, true) && !is_dir($uploadPath)) {
            throw new \RuntimeException(sprintf('Le dossier "%s" n\'a pas pu être créé.', $uploadPath));
        }

        try {
            $file->move($uploadPath, $filename);
        } catch (FileException $e) {
            throw new \RuntimeException('Erreur lors du téléchargement du fichier : ' . $e->getMessage());
        }

        return '/uploads/' . $targetDirectory . '/' . $filename;
    }

    public function remove(string $fileUrl): void
    {
        if (empty($fileUrl)) {
            return;
        }

        $filePath = $this->parameterBag->get('kernel.project_dir') . '/public' . $fileUrl;

        if (file_exists($filePath) && is_file($filePath)) {
            unlink($filePath);
        }
    }
}

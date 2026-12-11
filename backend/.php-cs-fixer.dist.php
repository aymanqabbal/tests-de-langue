<?php

$finder = (new PhpCsFixer\Finder())
    ->in(__DIR__)
    ->exclude('var')
    ->notPath([
        'config/bundles.php',
        'config/reference.php',
    ])
;

return (new PhpCsFixer\Config())
    ->setRules([
        '@Symfony' => true,
        // PHPStan reads the inline @var that types a returned value
        'phpdoc_to_comment' => ['allow_before_return_statement' => true],
    ])
    ->setFinder($finder)
;

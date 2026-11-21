<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Modules\Payments\Models\Payment;
use App\Modules\Payments\Services\PaymentService;
use Illuminate\Console\Command;
use RuntimeException;

final class AutoReleaseEscrow extends Command
{
    protected $signature = 'shiftbridge:release-escrow';

    protected $description = 'Release escrow payments whose hold period has elapsed';

    public function handle(PaymentService $payments): int
    {
        $eligible = Payment::query()
            ->where('escrow_status', 'held')
            ->whereNotNull('release_eligible_at')
            ->where('release_eligible_at', '<=', now())
            ->get();

        $released = 0;
        $skipped = 0;
        $failed = 0;

        foreach ($eligible as $payment) {
            try {
                $payments->releaseEscrow($payment, force: false);
                $released++;
            } catch (RuntimeException $e) {
                $skipped++;
                $this->warn($payment->id.': '.$e->getMessage());
            } catch (\Throwable $e) {
                $failed++;
                $this->error($payment->id.': '.$e->getMessage());
            }
        }

        $this->info("Released {$released}, skipped {$skipped}, failed {$failed}.");

        return self::SUCCESS;
    }
}

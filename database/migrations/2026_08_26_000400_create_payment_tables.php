<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('shift_id')->constrained('shifts')->cascadeOnDelete();
            $table->foreignUuid('employer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('worker_id')->constrained('users')->cascadeOnDelete();
            $table->decimal('amount', 12, 2);
            $table->decimal('platform_fee', 12, 2)->default(0);
            $table->decimal('worker_payout', 12, 2);
            $table->decimal('estimated_hours', 8, 2)->nullable();
            $table->decimal('actual_hours', 8, 2)->nullable();
            $table->decimal('adjustment_amount', 12, 2)->nullable();
            $table->string('adjustment_type')->nullable();
            $table->string('status')->default('pending');
            $table->decimal('escrow_amount', 12, 2)->nullable();
            $table->string('escrow_status')->nullable();
            $table->timestamp('escrow_held_at')->nullable();
            $table->timestamp('escrow_released_at')->nullable();
            $table->timestamp('release_eligible_at')->nullable();
            $table->boolean('auto_payout_eligible')->nullable();
            $table->string('stripe_payment_intent_id')->nullable();
            $table->string('stripe_transfer_id')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('payout_at')->nullable();
            $table->timestamps();
        });

        Schema::create('payment_escrow_holds', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('employer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('worker_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('shift_id')->nullable()->constrained('shifts')->nullOnDelete();
            $table->foreignUuid('payment_id')->nullable()->constrained('payments')->nullOnDelete();
            $table->unsignedBigInteger('estimated_amount_cents');
            $table->unsignedBigInteger('actual_amount_cents')->nullable();
            $table->integer('adjustment_cents')->nullable();
            $table->unsignedBigInteger('platform_fee_cents');
            $table->unsignedBigInteger('worker_payout_cents')->nullable();
            $table->string('status')->default('held');
            $table->string('hold_reason')->nullable();
            $table->string('release_reason')->nullable();
            $table->timestamp('held_at')->nullable();
            $table->timestamp('release_eligible_at')->nullable();
            $table->timestamp('released_at')->nullable();
            $table->timestamp('refunded_at')->nullable();
            $table->string('stripe_charge_id')->nullable();
            $table->string('stripe_payment_intent_id')->nullable();
            $table->string('stripe_refund_id')->nullable();
            $table->string('stripe_transfer_id')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('payment_audit_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('payment_id')->constrained('payments')->cascadeOnDelete();
            $table->uuid('actor_id');
            $table->string('actor_role');
            $table->string('action');
            $table->json('previous_state')->nullable();
            $table->json('new_state')->nullable();
            $table->json('metadata')->nullable();
            $table->string('ip_address')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('payment_disputes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('payment_id')->constrained('payments')->cascadeOnDelete();
            $table->uuid('initiated_by');
            $table->string('dispute_type');
            $table->text('reason');
            $table->string('status')->default('open');
            $table->string('priority')->nullable();
            $table->json('evidence_urls')->nullable();
            $table->unsignedInteger('escalation_level')->nullable();
            $table->timestamp('escalated_at')->nullable();
            $table->timestamp('sla_deadline')->nullable();
            $table->text('resolution_notes')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->uuid('resolved_by')->nullable();
            $table->timestamps();
        });

        Schema::create('dispute_escalation_rules', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('condition_type');
            $table->json('condition_value');
            $table->string('escalation_action');
            $table->json('action_params')->nullable();
            $table->unsignedInteger('priority_order')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('employer_payment_methods', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('employer_id')->constrained('users')->cascadeOnDelete();
            $table->string('stripe_customer_id');
            $table->string('stripe_payment_method_id')->nullable();
            $table->string('card_brand')->nullable();
            $table->string('card_last_four', 4)->nullable();
            $table->unsignedTinyInteger('card_exp_month')->nullable();
            $table->unsignedSmallInteger('card_exp_year')->nullable();
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });

        Schema::create('worker_stripe_accounts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->unique('user_id');
            $table->string('stripe_account_id');
            $table->boolean('details_submitted')->default(false);
            $table->boolean('onboarding_complete')->default(false);
            $table->boolean('payouts_enabled')->default(false);
            $table->timestamps();
        });

        Schema::create('collection_cases', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('employer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('payment_id')->nullable()->constrained('payments')->nullOnDelete();
            $table->unsignedBigInteger('original_amount_cents');
            $table->unsignedBigInteger('outstanding_amount_cents');
            $table->timestamp('payment_deadline');
            $table->string('status')->default('open');
            $table->unsignedInteger('contact_attempts')->default(0);
            $table->unsignedInteger('escalation_level')->nullable();
            $table->timestamp('first_reminder_sent_at')->nullable();
            $table->timestamp('second_reminder_sent_at')->nullable();
            $table->timestamp('final_notice_sent_at')->nullable();
            $table->timestamp('last_contact_at')->nullable();
            $table->timestamp('escalated_at')->nullable();
            $table->string('resolution_type')->nullable();
            $table->text('resolution_notes')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->uuid('resolved_by')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('collection_cases');
        Schema::dropIfExists('worker_stripe_accounts');
        Schema::dropIfExists('employer_payment_methods');
        Schema::dropIfExists('dispute_escalation_rules');
        Schema::dropIfExists('payment_disputes');
        Schema::dropIfExists('payment_audit_logs');
        Schema::dropIfExists('payment_escrow_holds');
        Schema::dropIfExists('payments');
    }
};
